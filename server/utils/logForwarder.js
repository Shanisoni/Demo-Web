const axios = require('axios');
const fs = require('fs');
const path = require('path');
const logger = require('./logger');

class LogForwarder {
  constructor() {
    this.isEnabled = process.env.LOG_FORWARDING_ENABLED === 'true';
    this.forwardingUrl = process.env.LOG_FORWARDING_URL;
    this.apiKey = process.env.LOG_FORWARDING_API_KEY;
    this.batchSize = parseInt(process.env.LOG_FORWARDING_BATCH_SIZE) || 10;
    this.interval = parseInt(process.env.LOG_FORWARDING_INTERVAL) || 5000;
    this.queue = [];
    this.isRunning = false;
    this.retryQueue = [];
    this.maxRetries = 3;
    this.retryDelay = 1000;
    
    // Create queue file for persistence
    this.queueFile = path.join(process.env.LOG_FILE_PATH || './logs', 'forwarding-queue.json');
    this.loadQueue();
  }

  // Load queue from disk on startup
  loadQueue() {
    try {
      if (fs.existsSync(this.queueFile)) {
        const data = fs.readFileSync(this.queueFile, 'utf8');
        this.queue = JSON.parse(data);
        logger.info(`Loaded ${this.queue.length} log entries from queue file`);
      }
    } catch (error) {
      logger.error('Failed to load queue file:', error);
    }
  }

  // Save queue to disk
  saveQueue() {
    try {
      fs.writeFileSync(this.queueFile, JSON.stringify(this.queue, null, 2));
    } catch (error) {
      logger.error('Failed to save queue file:', error);
    }
  }

  // Add log entry to forwarding queue
  addLogEntry(logEntry) {
    if (!this.isEnabled) return;

    const enrichedEntry = {
      ...logEntry,
      forwardedAt: new Date().toISOString(),
      id: this.generateId(),
      retryCount: 0
    };

    this.queue.push(enrichedEntry);
    this.saveQueue();

    // Process immediately if batch size reached
    if (this.queue.length >= this.batchSize) {
      this.processQueue();
    }
  }

  // Generate unique ID for log entries
  generateId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // Start the forwarding process
  start() {
    if (!this.isEnabled) {
      logger.info('Log forwarding is disabled');
      return;
    }

    if (this.isRunning) {
      logger.warn('Log forwarder is already running');
      return;
    }

    this.isRunning = true;
    logger.info('Starting log forwarder', {
      url: this.forwardingUrl,
      batchSize: this.batchSize,
      interval: this.interval
    });

    // Process queue immediately if there are pending logs
    if (this.queue.length > 0) {
      this.processQueue();
    }

    // Set up interval processing
    this.intervalId = setInterval(() => {
      this.processQueue();
    }, this.interval);
  }

  // Stop the forwarding process
  stop() {
    if (!this.isRunning) return;

    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    // Process remaining queue items
    this.processQueue(true);
    logger.info('Log forwarder stopped');
  }

  // Process the forwarding queue
  async processQueue(force = false) {
    if (!this.isEnabled || (!force && this.queue.length === 0)) return;

    const batch = this.queue.splice(0, this.batchSize);
    if (batch.length === 0) return;

    try {
      await this.forwardBatch(batch);
      this.saveQueue();
    } catch (error) {
      logger.error('Failed to forward log batch:', error);
      // Add failed batch back to queue for retry
      this.queue.unshift(...batch);
      this.saveQueue();
    }
  }

  // Forward a batch of logs
  async forwardBatch(batch) {
    if (!this.forwardingUrl || !this.apiKey) {
      logger.warn('Log forwarding URL or API key not configured');
      return;
    }

    const payload = {
      logs: batch,
      metadata: {
        source: 'demo-web-app',
        timestamp: new Date().toISOString(),
        batchSize: batch.length,
        version: process.env.npm_package_version || '1.0.0'
      }
    };

    const config = {
      method: 'POST',
      url: this.forwardingUrl,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'User-Agent': 'Demo-Web-App-LogForwarder/1.0.0'
      },
      data: payload,
      timeout: 10000,
      validateStatus: (status) => status < 500 // Don't throw on 4xx errors
    };

    const response = await axios(config);
    
    if (response.status >= 200 && response.status < 300) {
      logger.info(`Successfully forwarded ${batch.length} log entries`, {
        statusCode: response.status,
        responseTime: response.headers['x-response-time'] || 'unknown'
      });
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  }

  // Retry failed logs
  async retryFailedLogs() {
    if (this.retryQueue.length === 0) return;

    const retryBatch = this.retryQueue.splice(0, this.batchSize);
    
    for (const logEntry of retryBatch) {
      if (logEntry.retryCount >= this.maxRetries) {
        logger.error('Max retries exceeded for log entry', { id: logEntry.id });
        continue;
      }

      logEntry.retryCount++;
      logEntry.lastRetryAt = new Date().toISOString();

      try {
        await this.forwardBatch([logEntry]);
        logger.info('Successfully retried log entry', { id: logEntry.id });
      } catch (error) {
        logger.error('Retry failed for log entry', { 
          id: logEntry.id, 
          retryCount: logEntry.retryCount,
          error: error.message 
        });
        
        if (logEntry.retryCount < this.maxRetries) {
          this.retryQueue.push(logEntry);
        }
      }
    }
  }

  // Get forwarding statistics
  getStats() {
    return {
      isEnabled: this.isEnabled,
      isRunning: this.isRunning,
      queueLength: this.queue.length,
      retryQueueLength: this.retryQueue.length,
      forwardingUrl: this.forwardingUrl ? 'configured' : 'not configured',
      batchSize: this.batchSize,
      interval: this.interval
    };
  }

  // Test forwarding connection
  async testConnection() {
    if (!this.forwardingUrl || !this.apiKey) {
      throw new Error('Log forwarding URL or API key not configured');
    }

    const testLog = {
      type: 'test',
      message: 'Test log entry from demo web app',
      timestamp: new Date().toISOString(),
      service: 'demo-web-app'
    };

    await this.forwardBatch([testLog]);
    logger.info('Log forwarding connection test successful');
  }
}

module.exports = new LogForwarder();
