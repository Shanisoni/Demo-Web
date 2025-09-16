# Conversation Explorer Schema - Visual Documentation

## 1. Core Schema Architecture (Concepts + Asks + Connections)

```mermaid
graph TB
    subgraph "CONCEPTS (The Big Things)"
        C1[Brand: Board]
        C2[Category: Headphones]
        C3[Feature: Battery Life]
        C4[College: MIT]
        C5[Program: MBA]
        C6[Requirement: GMAT Score]
    end
    
    subgraph "ASKS (The Questions People Type)"
        A1["Board headphones"]
        A2["Board headphone features"]
        A3["Battery life of Board headphones"]
        A4["MIT MBA requirements"]
        A5["MIT MBA placements"]
        A6["Board vs Sony headphones"]
    end
    
    subgraph "CONNECTIONS (How They Link)"
        A1 -->|ASKS_ABOUT| C1
        A1 -->|ASKS_ABOUT| C2
        A2 -->|ASKS_ABOUT| C1
        A2 -->|ASKS_ABOUT| C2
        A3 -->|ASKS_ABOUT| C3
        A4 -->|ASKS_ABOUT| C4
        A4 -->|ASKS_ABOUT| C5
        A5 -->|ASKS_ABOUT| C4
        A5 -->|ASKS_ABOUT| C5
        A6 -->|ASKS_ABOUT| C1
        A6 -->|ASKS_ABOUT| C2
        
        C1 -->|HAS_CATEGORY| C2
        C2 -->|HAS_FEATURE| C3
        C4 -->|OFFERS_PROGRAM| C5
        C5 -->|HAS_REQUIREMENT| C6
    end
```

## 2. Growing Conversation Tree - Board Headphones Example

```mermaid
graph TD
    subgraph "Initial State"
        A1["Board headphones"] --> B1[Board Brand]
        A1 --> C1[Headphones Category]
        B1 -->|HAS_CATEGORY| C1
    end
    
    subgraph "After More Prompts"
        A2["Board headphone features"] --> B1
        A2 --> C1
        A3["Battery life of Board headphones"] --> B1
        A3 --> C1
        A3 --> F1[Battery Life Feature]
        C1 -->|HAS_FEATURE| F1
        
        A4["Board vs Sony headphones"] --> B1
        A4 --> C1
        A4 --> B2[Sony Brand]
        B1 -->|COMPETITOR_OF| B2
    end
    
    subgraph "Tree Growth Over Time"
        A5["Board headphones price"] --> B1
        A5 --> C1
        A5 --> F2[Price Feature]
        C1 -->|HAS_FEATURE| F2
        
        A6["Board headphones reviews"] --> B1
        A6 --> C1
        A6 --> F3[Reviews Feature]
        C1 -->|HAS_FEATURE| F3
    end
```

## 3. MIT MBA Scenario - Academic Domain

```mermaid
graph TD
    subgraph "Academic Conversation Tree"
        A1["MIT MBA requirements"] --> C1[MIT College]
        A1 --> P1[MBA Program]
        A1 --> R1[GMAT Score Requirement]
        
        A2["MIT MBA placements"] --> C1
        A2 --> P1
        A2 --> F1[Placement Statistics]
        
        A3["MIT vs Harvard MBA"] --> C1
        A3 --> P1
        A3 --> C2[Harvard College]
        A3 --> P2[Harvard MBA]
        
        A4["MIT MBA cost"] --> C1
        A4 --> P1
        A4 --> F2[Tuition Fees]
        
        C1 -->|OFFERS_PROGRAM| P1
        P1 -->|HAS_REQUIREMENT| R1
        P1 -->|HAS_FEATURE| F1
        P1 -->|HAS_FEATURE| F2
        C1 -->|COMPETITOR_OF| C2
        P1 -->|COMPETITOR_OF| P2
    end
```

## 4. Time Dimension - Evolution Tracking

```mermaid
timeline
    title Conversation Tree Evolution Over Time
    
    section September 2024
        Initial Prompt : "Board headphones"
        Tree Growth : Brand + Category nodes created
        
    section October 2024
        Feature Discovery : "Board headphone features"
        Tree Growth : Feature nodes added
        
    section November 2024
        Competition Analysis : "Board vs Sony headphones"
        Tree Growth : Competitor relationships established
        
    section December 2024
        Price Research : "Board headphones price"
        Tree Growth : Pricing feature branch added
        
    section January 2025
        Review Analysis : "Board headphones reviews"
        Tree Growth : Review feature branch added
```

## 5. Multi-Domain Schema Application

```mermaid
graph TB
    subgraph "PRODUCTS DOMAIN"
        P1[Brand: Nike] --> P2[Category: Shoes]
        P2 --> P3[Feature: Comfort]
        P2 --> P4[Feature: Durability]
        P1 -->|COMPETITOR_OF| P5[Brand: Adidas]
    end
    
    subgraph "EDUCATION DOMAIN"
        E1[College: MIT] --> E2[Program: MBA]
        E2 --> E3[Requirement: GMAT]
        E2 --> E4[Feature: Placements]
        E1 -->|COMPETITOR_OF| E5[College: Harvard]
    end
    
    subgraph "TECHNOLOGY DOMAIN"
        T1[Company: Apple] --> T2[Product: iPhone]
        T2 --> T3[Feature: Camera]
        T2 --> T4[Feature: Battery]
        T1 -->|COMPETITOR_OF| T5[Company: Samsung]
    end
    
    subgraph "UNIVERSAL SCHEMA PATTERN"
        US1[Entity] --> US2[Category/Type]
        US2 --> US3[Attributes/Features]
        US1 -->|RELATIONSHIP| US4[Other Entity]
    end
```

## 6. Advanced Schema with Time Stamps

```mermaid
graph TD
    subgraph "Node with Time Dimension"
        N1["Board Brand<br/>createdAt: 2024-09-20T10:00:00Z<br/>lastUpdated: 2024-12-15T14:30:00Z"]
    end
    
    subgraph "Connection with Time Dimension"
        C1["Board → Sony<br/>type: COMPETITOR_OF<br/>createdAt: 2024-11-10T09:15:00Z<br/>strength: 0.85"]
    end
    
    subgraph "Ask with Time Dimension"
        A1["Board headphones<br/>createdAt: 2024-09-20T10:00:00Z<br/>frequency: 15<br/>lastAsked: 2024-12-20T16:45:00Z"]
    end
```

## 7. Complete System Architecture

```mermaid
graph TB
    subgraph "INPUT LAYER"
        I1[User Prompts/Queries]
        I2[Search Terms]
        I3[Conversation Data]
    end
    
    subgraph "PROCESSING LAYER"
        P1[Entity Extraction]
        P2[Relationship Detection]
        P3[Time Stamping]
        P4[Normalization]
    end
    
    subgraph "STORAGE LAYER"
        S1[Concept Nodes]
        S2[Ask Nodes]
        S3[Connection Edges]
        S4[Time Metadata]
    end
    
    subgraph "OUTPUT LAYER"
        O1[Growing Knowledge Tree]
        O2[Trend Analysis]
        O3[Relationship Mapping]
        O4[Conversation Insights]
    end
    
    I1 --> P1
    I2 --> P1
    I3 --> P1
    P1 --> P2
    P2 --> P3
    P3 --> P4
    P4 --> S1
    P4 --> S2
    P4 --> S3
    P4 --> S4
    S1 --> O1
    S2 --> O1
    S3 --> O1
    S4 --> O2
    O1 --> O3
    O2 --> O4
```

## Key Insights from the Visual Representation:

### 1. **Universal Pattern Recognition**
- Every domain follows the same pattern: Entity → Category → Features → Relationships
- The schema is domain-agnostic but captures domain-specific nuances

### 2. **Dynamic Growth Mechanism**
- Each new prompt acts as a seed that can sprout new branches
- The tree grows organically based on user behavior and interests

### 3. **Time-Aware Intelligence**
- Every node and connection carries temporal metadata
- Enables trend analysis and evolution tracking

### 4. **Multi-Dimensional Relationships**
- Not just simple parent-child relationships
- Complex networks of competitors, features, requirements, and associations

### 5. **Conversation-Driven Learning**
- The system learns from how people actually ask questions
- Captures both explicit and implicit relationships through language patterns

This schema represents a **living, breathing knowledge system** that grows smarter with every conversation, making it uniquely powerful for understanding how people think and talk about any domain.
