export interface RoleCompetencyMap {
  id: string;
  name: string;
  track: string;
  description: string;
  coreCompetencies: string[];
  subDisciplines: string[];
  expectedConcepts: {
    associate: string[];
    senior: string[];
    staff: string[];
    executive: string[];
  };
  sampleCodingChallenges: {
    title: string;
    focus: string;
    durationMinutes: number;
  }[];
  sampleCrisisScenarios: {
    title: string;
    severity: string;
    durationMinutes: number;
    blastRadius: string;
    incidentType: string;
  }[];
  evaluationRubrics: {
    criteria: string;
    weight: number;
    description: string;
  }[];
}

export const ROLE_COMPETENCY_MAPS: Record<string, RoleCompetencyMap> = {
  "full-stack": {
    id: "full-stack",
    name: "Full Stack",
    track: "Web & Distributed Full Stack",
    description: "End-to-end web architecture, real-time client-server synchronization, edge rendering, and secure API federation.",
    coreCompetencies: [
      "Next.js App Router & Server Components (RSC)",
      "Real-time WebSocket & SSE Synchronization",
      "API Federation (GraphQL / REST / gRPC-Web)",
      "Database Modeling, Indexing & Connection Pooling",
      "End-to-End Security, Auth & RBAC",
      "Web Performance, Core Web Vitals & Caching",
    ],
    subDisciplines: ["Frontend Architecture", "Backend APIs", "Data Persistence", "State Sync", "CI/CD Deployment"],
    expectedConcepts: {
      associate: ["DOM manipulation", "REST APIs", "Async/await", "SQL joins", "JWT auth", "Component lifecycle"],
      senior: ["RSC hydration boundaries", "Optimistic UI mutations", "DB query optimization", "Redis caching", "Micro-frontends"],
      staff: ["Multi-region edge replication", "CQRS & event sourcing", "Zero-downtime DB migrations", "Schema federation"],
      executive: ["Tech stack consolidation", "Developer velocity vs maintenance cost", "Multi-cloud vendor contracts"],
    },
    sampleCodingChallenges: [
      { title: "Implement Real-Time Collaborative Cursor State Sync", focus: "WebSockets & conflict resolution", durationMinutes: 15 },
      { title: "Design High-Throughput In-Memory Rate Limiter", focus: "Sliding window token bucket", durationMinutes: 12 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 OUTAGE: WebSocket Gateway Connection Exhaustion across US-East",
        severity: "P0",
        durationMinutes: 8,
        blastRadius: "120,000 active sessions dropped",
        incidentType: "Connection Pool Starvation",
      },
    ],
    evaluationRubrics: [
      { criteria: "Full Stack Architecture Cohesion", weight: 30, description: "Integration between client state and server guarantees" },
      { criteria: "Data Layer & Performance", weight: 25, description: "Query optimization and cache invalidation mechanics" },
      { criteria: "System Reliability & Error Handling", weight: 25, description: "Resilience under network timeouts and connection drops" },
      { criteria: "Communication & Trade-off Defense", weight: 20, description: "Clarity in justifying architectural compromises" },
    ],
  },

  "frontend": {
    id: "frontend",
    name: "Frontend",
    track: "UI, Web Performance & Client Architecture",
    description: "Advanced browser internals, render tree pipeline, state machines, design systems, and extreme Core Web Vitals optimization.",
    coreCompetencies: [
      "Browser Rendering Engine & Compositor Thread",
      "Core Web Vitals Optimization (INP, LCP, CLS)",
      "Complex State Machines (XState / Signals / Redux)",
      "Micro-Frontend Federation & Module Sharing",
      "Accessible Design Systems (WCAG 2.2 AA/AAA)",
      "Offline Sync & Progressive Web Apps (Service Workers)",
    ],
    subDisciplines: ["Browser Internals", "Rendering Performance", "State Architecture", "Design Systems", "Client Security (CSP/XSS)"],
    expectedConcepts: {
      associate: ["CSS Flex/Grid", "DOM events & bubbling", "Promises", "Semantic HTML", "Unit testing (Jest/Testing Library)"],
      senior: ["Layout thrashing & reflow avoidance", "Tree-shaking & code splitting", "Web Workers offloading", "Custom renderers"],
      staff: ["Enterprise design token architecture", "Micro-frontend dependency deduplication", "Client telemetry at scale"],
      executive: ["Design-to-code velocity pipelines", "Frontend infrastructure budget", "Accessibility compliance liability"],
    },
    sampleCodingChallenges: [
      { title: "Build Virtualized List for 500,000 DOM Elements", focus: "Windowing & dynamic item heights", durationMinutes: 15 },
      { title: "Construct Fine-Grained Reactive Signal Primitives", focus: "Dependency tracking & batching", durationMinutes: 12 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 CLIENT SPIKE: Interaction to Next Paint (INP) Degraded to 1,800ms",
        severity: "P0",
        durationMinutes: 7,
        blastRadius: "98% conversion funnel drop on mobile devices",
        incidentType: "Main Thread Lockup",
      },
    ],
    evaluationRubrics: [
      { criteria: "Browser Internals & Performance", weight: 35, description: "Mastery of the browser compositor and render tree" },
      { criteria: "Scalable Component Architecture", weight: 30, description: "Extensible component primitives and token design" },
      { criteria: "Accessibility & Edge Case Handling", weight: 20, description: "Inclusive engineering and screen reader compliance" },
      { criteria: "Engineering Communication", weight: 15, description: "Clear articulation of user-facing latency trade-offs" },
    ],
  },

  "backend": {
    id: "backend",
    name: "Backend",
    track: "Distributed Systems, Data Engines & High-Load APIs",
    description: "Distributed consensus, asynchronous event queues, database partitioning, high concurrency, and packet-level reliability.",
    coreCompetencies: [
      "Distributed Consensus Algorithms (Raft, Paxos)",
      "High-Throughput Streaming (Kafka, Redpanda)",
      "Storage Engines (LSM Trees, B-Trees, Write-Ahead Logs)",
      "Concurrency Models (Actor, CSP, Epoll/Async IO)",
      "Data Partitioning, Sharding & Consistent Hashing",
      "Zero-Downtime Live Schema Migrations",
    ],
    subDisciplines: ["Distributed Consensus", "Event Streaming", "Storage Engine Internals", "Concurrency", "Network Protocol Design"],
    expectedConcepts: {
      associate: ["Relational databases", "REST endpoints", "Connection pools", "Basic indexing", "Multi-threading basics"],
      senior: ["Kafka partition rebalancing", "Database transaction isolation levels", "Cache stampede prevention", "gRPC / Protobuf"],
      staff: ["Split-brain resolution", "Asynchronous multi-region dual writes", "Custom LSM tree compaction algorithms"],
      executive: ["Global disaster recovery strategy", "Infrastructure unit economics", "Multi-tenant data isolation compliance"],
    },
    sampleCodingChallenges: [
      { title: "Implement Raft Heartbeat & Term Election Lease", focus: "Distributed state machine invariants", durationMinutes: 16 },
      { title: "Design Thread-Safe Lock-Free Ring Buffer", focus: "Atomic CAS & cache-line padding", durationMinutes: 12 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 OUTAGE: Kafka Partition Broker Network Split-Brain",
        severity: "P0",
        durationMinutes: 9,
        blastRadius: "Data replication lag exceeded 450,000 messages",
        incidentType: "Asymmetric Partition",
      },
    ],
    evaluationRubrics: [
      { criteria: "Distributed Systems Correctness", weight: 35, description: "Raft/CAP understanding and edge failure mitigation" },
      { criteria: "High Concurrency & Storage Internals", weight: 30, description: "Lock contention, WAL logging, and index depth" },
      { criteria: "Crisis Recovery Instincts", weight: 20, description: "Prioritizing data durability during catastrophic failures" },
      { criteria: "Technical Articulation", weight: 15, description: "Uncompromising clarity under adversarial inquiry" },
    ],
  },

  "java": {
    id: "java",
    name: "Java",
    track: "Enterprise JVM & High-Performance Java Systems",
    description: "JVM internal memory model, garbage collection mechanics (ZGC/Shenandoah), Project Loom virtual threads, and Spring Boot at scale.",
    coreCompetencies: [
      "JVM Memory Model & Bytecode Optimization",
      "Low-Latency GC Tuning (ZGC, Shenandoah, G1GC)",
      "Project Loom Virtual Threads & Structured Concurrency",
      "Spring Boot 3 / Micrometer / Reactive Spring WebFlux",
      "JMM (Java Memory Model): volatile, happens-before, CAS",
      "High-Throughput Netty & ByteBuf Management",
    ],
    subDisciplines: ["JVM Internals", "Garbage Collection", "Concurrent Collections", "Enterprise Frameworks", "Profiling (JFR/async-profiler)"],
    expectedConcepts: {
      associate: ["OOP fundamentals", "Generics", "Collections framework", "Spring Boot basic annotations", "JDBC basics"],
      senior: ["Metaspace vs Heap tuning", "ConcurrentHashMap internal bucket locking", "HikariCP pooling", "WebFlux reactive streams"],
      staff: ["Custom ClassLoader isolation", "Bytecode manipulation (ByteBuddy)", "Zero-copy Netty ByteBuf off-heap pooling"],
      executive: ["Java version migration roadmap (Java 8/11 to 21+)", "JVM enterprise licensing", "Cloud compute cost optimization"],
    },
    sampleCodingChallenges: [
      { title: "Implement Custom Non-Blocking Bounded Queue using VarHandle", focus: "CAS & memory fences", durationMinutes: 15 },
      { title: "Build Thread-Safe Sliding Window Metric Accumulator", focus: "LongAdder & cache stripe distribution", durationMinutes: 12 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 JVM OUTAGE: Stop-the-World GC Pause Exceeding 14 Seconds",
        severity: "P0",
        durationMinutes: 8,
        blastRadius: "Kubernetes liveness probes failed, restarting 40 payment pods",
        incidentType: "Memory Leaks & Heap Exhaustion",
      },
    ],
    evaluationRubrics: [
      { criteria: "JVM Internals & Memory Architecture", weight: 35, description: "Memory fences, garbage collector mechanics, and off-heap allocations" },
      { criteria: "Concurrency & High Throughput", weight: 30, description: "Loom virtual threads vs platform threads and contention mitigation" },
      { criteria: "Production Profiling & RCA", weight: 20, description: "JFR, heap dumps, and thread dump diagnostics" },
      { criteria: "Architectural Justification", weight: 15, description: "Pragmatic framework choices and latency commitments" },
    ],
  },

  "android": {
    id: "android",
    name: "Android",
    track: "Mobile Systems, Jetpack Compose & Android OS Internals",
    description: "Jetpack Compose compiler internals, Kotlin Coroutines & Flow, memory leak mitigation, Android Binder IPC, and offline-first persistence.",
    coreCompetencies: [
      "Jetpack Compose Recomposition & Slot API Internals",
      "Kotlin Coroutines, Dispatchers & StateFlow / SharedFlow",
      "Android Binder IPC, AIDL & Foreground Services",
      "Memory Leak Detection & LeakCanary / Profiler",
      "Room DB, EncryptedSharedPreferences & Offline Sync",
      "App Startup Time (Baseline Profiles & App Startup Library)",
    ],
    subDisciplines: ["Compose UI", "Coroutines & Reactive State", "OS Architecture & IPC", "Memory & Performance", "Offline Synchronization"],
    expectedConcepts: {
      associate: ["Activities & Fragments", "XML Layouts / basic Compose", "ViewModel & LiveData", "Retrofit", "RecyclerView"],
      senior: ["SideEffect / DisposableEffect lifecycle", "Flow backpressure handling", "Room transaction migration", "WorkManager"],
      staff: ["Custom Compose layout measurement (SubcomposeLayout)", "NDK / C++ JNI bridge optimization", "Modular Gradle build caching"],
      executive: ["Android device fragmentation strategy", "Play Store policy compliance", "Battery & data consumption governance"],
    },
    sampleCodingChallenges: [
      { title: "Build Custom SubcomposeLayout with Dynamic Viewport Measure", focus: "Compose layout phases", durationMinutes: 15 },
      { title: "Implement Offline-First Conflict-Free State Flow Sync", focus: "Coroutines & Room transactions", durationMinutes: 12 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 MOBILE CRASH: ANR (Application Not Responding) Rate Spiked to 8.4%",
        severity: "P0",
        durationMinutes: 8,
        blastRadius: "Google Play Store vitals threshold breached, app delisting warning",
        incidentType: "Main Thread Binder Contention",
      },
    ],
    evaluationRubrics: [
      { criteria: "Android Runtime & OS Architecture", weight: 35, description: "Binder IPC, lifecycle handling, and Android memory limits" },
      { criteria: "Jetpack Compose & Kotlin Modernity", weight: 30, description: "Clean recomposition boundaries and coroutine cancellation" },
      { criteria: "Profiling & ANR Debugging", weight: 20, description: "Tracing systrace, ANR stack traces, and memory allocations" },
      { criteria: "Platform Philosophy & Standards", weight: 15, description: "Google Play vitals and battery efficiency" },
    ],
  },

  "ios": {
    id: "ios",
    name: "iOS",
    track: "Apple Platforms, Swift Concurrency & Native iOS Internals",
    description: "Swift concurrency actors, ARC memory management, SwiftUI view tree diffing, CoreData/SwiftData concurrency, and Metal/CoreAnimation.",
    coreCompetencies: [
      "Swift 6 Concurrency (Actors, Sendable, Tasks)",
      "Automatic Reference Counting (ARC) & Retain Cycles",
      "SwiftUI View Rendering Tree & PreferenceKeys",
      "CoreData Multi-Threaded ManagedObjectContext / SwiftData",
      "URLSession Network Caching & Background Downloads",
      "CoreAnimation Layer Optimization & Frame Rate Drops (60/120fps)",
    ],
    subDisciplines: ["Swift Concurrency", "SwiftUI / UIKit Architecture", "Memory Management (ARC)", "Local Persistence", "Performance Profiling (Instruments)"],
    expectedConcepts: {
      associate: ["Swift optionals", "ViewControllers", "Delegates & Protocols", "AutoLayout", "Grand Central Dispatch (GCD)"],
      senior: ["Actor reentrancy", "Combine publishers vs AsyncSequence", "Instruments Time Profiler", "Dynamic type & VoiceOver"],
      staff: ["Custom metal shaders for low-power GPU rendering", "Modular SPM mono-repo dependency resolution", "Darwin OS kernel IPC"],
      executive: ["App Store review guideline risk management", "Privacy manifest compliance", "Enterprise iOS fleet governance"],
    },
    sampleCodingChallenges: [
      { title: "Implement Thread-Safe Distributed Cache with Swift Actors", focus: "Swift 6 Sendable & isolation", durationMinutes: 15 },
      { title: "Build High-Performance Dynamic Layout with PreferenceKeys", focus: "SwiftUI render graph", durationMinutes: 12 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 iOS CRASH: OOM (Out Of Memory) Jetsam Kill Rate Spiked to 12%",
        severity: "P0",
        durationMinutes: 8,
        blastRadius: "Immediate app termination during high-resolution media ingest",
        incidentType: "Unbounded Image Memory Buffers",
      },
    ],
    evaluationRubrics: [
      { criteria: "Swift Concurrency & Thread Safety", weight: 35, description: "Actors, data race freedom, and task cancellation" },
      { criteria: "ARC & Memory Optimization", weight: 30, description: "Retain cycle diagnostics, Instruments analysis, and Jetsam avoidance" },
      { criteria: "UI Performance & Frame Budget", weight: 20, description: "Smooth 120Hz ProMotion animation and view diffing" },
      { criteria: "Apple Platform Design Principles", weight: 15, description: "Adherence to HIG and accessibility guidelines" },
    ],
  },

  "ai-ml": {
    id: "ai-ml",
    name: "AI/ML",
    track: "Machine Learning Systems, LLM Serving & Distributed Training",
    description: "Low-latency LLM inference pipelines, GPU memory scheduling (PagedAttention), vector indexes (HNSW/IVF), model quantization, and distributed training.",
    coreCompetencies: [
      "LLM Serving Engines (vLLM, TensorRT-LLM, TGI)",
      "PagedAttention, KV Cache Management & Continuous Batching",
      "Vector Embeddings & ANN Search (HNSW, IVF-PQ)",
      "Model Quantization (AWQ, GPTQ, BitsAndBytes FP8/INT4)",
      "Distributed Training (FSDP, DeepSpeed ZeRO 1/2/3, Megatron)",
      "Evaluation Frameworks, Guardrails & Hallucination Mitigation",
    ],
    subDisciplines: ["Inference Serving", "Vector Indexing", "Distributed Training", "Quantization & Compilers", "MLOps & GPU Scheduling"],
    expectedConcepts: {
      associate: ["PyTorch tensors", "Gradient descent", "Linear algebra", "Hugging Face transformers", "Overfitting regularization"],
      senior: ["KV cache memory sizing", "LoRA / QLoRA fine-tuning", "Triton inference server", "Vector database latency tuning"],
      staff: ["Pipeline & tensor parallelism overlap", "Custom CUDA / Triton kernel acceleration", "Speculative decoding"],
      executive: ["GPU cluster reservation economics ($/token)", "Proprietary IP data licensing", "Responsible AI compliance"],
    },
    sampleCodingChallenges: [
      { title: "Calculate PagedAttention KV Cache GPU Memory Overhead", focus: "Sequence length & batch sizing", durationMinutes: 15 },
      { title: "Implement HNSW Greedy Graph Traversal Algorithm", focus: "Cosine distance & priority queues", durationMinutes: 14 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 GPU OUTAGE: CUDA Out-Of-Memory (OOM) Cascading Cluster Failure",
        severity: "P0",
        durationMinutes: 9,
        blastRadius: "All 128 H100 inference pods crashed due to un-truncated prompt batch",
        incidentType: "KV Cache Allocation Spike",
      },
    ],
    evaluationRubrics: [
      { criteria: "GPU Systems & Inference Latency", weight: 35, description: "Deep understanding of KV cache, memory bandwidth, and TTFT" },
      { criteria: "Model Training & Quantization", weight: 30, description: "Parallelism, quantization precision trade-offs, and perplexity" },
      { criteria: "Vector Retrieval & Search", weight: 20, description: "ANN indexing strategies and recall vs latency boundaries" },
      { criteria: "Economic Feasibility", weight: 15, description: "Token generation cost reduction and capacity planning" },
    ],
  },

  "devops": {
    id: "devops",
    name: "DevOps",
    track: "Platform Engineering, SRE, Chaos & Cloud Infrastructure",
    description: "Kubernetes custom operators, GitOps controllers, eBPF networking, multi-cloud disaster recovery, and automated incident triage.",
    coreCompetencies: [
      "Kubernetes Operator Pattern & Custom Resource Definitions (CRDs)",
      "Infrastructure as Code (Terraform, OpenTofu, Pulumi)",
      "GitOps & Progressive Delivery (ArgoCD, Flagger, Canary Rollouts)",
      "Observability Stacks (Prometheus, Grafana, OpenTelemetry, Tempo)",
      "Linux Kernel Internals, eBPF & Cilium CNI Networking",
      "Chaos Engineering & Disaster Recovery Drills (Chaos Mesh)",
    ],
    subDisciplines: ["Kubernetes Platform", "IaC & GitOps", "Observability", "Cloud Networking & eBPF", "Site Reliability Engineering"],
    expectedConcepts: {
      associate: ["Docker containers", "Basic CI/CD (GitHub Actions)", "Linux bash scripts", "Basic cloud VPC", "Terraform modules"],
      senior: ["Kubernetes HPA / VPA tuning", "StatefulSet volume recovery", "PromQL alert thresholding", "Ingress controllers (Envoy/Traefik)"],
      staff: ["Multi-region active-active mesh routing", "Custom eBPF packet inspection filters", "Zero-trust service identity (SPIFFE/SPIRE)"],
      executive: ["Cloud repatriation financial models", "Global SOC2 / FedRAMP audit posture", "SLO error budget governance"],
    },
    sampleCodingChallenges: [
      { title: "Write Custom Kubernetes Reconciler Loop in Go", focus: "Controller-runtime & status subresources", durationMinutes: 15 },
      { title: "Design High-Availability Multi-Cluster Cilium Mesh", focus: "BGP peering & cross-cluster routing", durationMinutes: 14 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 INFRA OUTAGE: Kubernetes etcd Cluster Quorum Loss in Production",
        severity: "P0",
        durationMinutes: 9,
        blastRadius: "All control plane API requests rejected; unable to deploy or scale",
        incidentType: "etcd Disk Fsync Latency Spike",
      },
    ],
    evaluationRubrics: [
      { criteria: "Kubernetes & Linux Kernel Architecture", weight: 35, description: "Deep operator patterns, cgroups, and eBPF networking" },
      { criteria: "High-Availability & Disaster Recovery", weight: 30, description: "Disaster recovery RTO/RPO commitments and stateful failovers" },
      { criteria: "Incident Command & SRE Triage", weight: 20, description: "Decisive runbook execution under extreme pressure" },
      { criteria: "Security & Cloud Economics", weight: 15, description: "Least-privilege zero-trust posture and infrastructure ROI" },
    ],
  },

  "data-engineering": {
    id: "data-engineering",
    name: "Data Engineering",
    track: "Large-Scale Data Platforms, Lakehouses & Streaming Pipelines",
    description: "Real-time stream processing (Apache Flink/Spark), modern table formats (Apache Iceberg/Delta Lake), data mesh modeling, and idempotent pipelines.",
    coreCompetencies: [
      "Stream Processing (Apache Flink, Spark Structured Streaming)",
      "Open Table Formats (Apache Iceberg, Delta Lake, Hudi)",
      "Distributed Storage Partitioning & File Compaction",
      "Workflow Orchestration (Airflow, Dagster, Prefect)",
      "Data Quality & Contract Enforcement (Great Expectations, dbt)",
      "CDC (Change Data Capture) Pipelines via Debezium & Kafka",
    ],
    subDisciplines: ["Stream Processing", "Lakehouse Architecture", "Batch ETL & dbt", "Orchestration & Lineage", "Data Governance"],
    expectedConcepts: {
      associate: ["SQL window functions", "Data normalization", "Basic Pandas", "Cron scheduling", "Parquet file format basics"],
      senior: ["Flink state backends (RocksDB)", "Iceberg metadata snapshot trees", "Late-arriving data watermarks", "dbt incremental models"],
      staff: ["Sub-second exactly-once streaming semantics", "Global CDC reconciliation with Outbox pattern", "Lakehouse cost partitioning"],
      executive: ["Data mesh domain-driven governance", "Compliance (GDPR right-to-be-forgotten on lakehouse)", "Data platform ROI"],
    },
    sampleCodingChallenges: [
      { title: "Implement Watermarking & Windowed Aggregation in Apache Flink", focus: "Event time & out-of-order handling", durationMinutes: 15 },
      { title: "Design Iceberg Metadata Partition Pruning Optimization", focus: "Manifest list file inspection", durationMinutes: 13 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 DATA CRISIS: 8-Hour Streaming Checkpoint Corrupted in Flink",
        severity: "P0",
        durationMinutes: 8,
        blastRadius: "Financial ledger pipeline halted; 40 million pending settlement events",
        incidentType: "RocksDB State Backend Desync",
      },
    ],
    evaluationRubrics: [
      { criteria: "Stream Processing & State Management", weight: 35, description: "Watermarks, checkpointing, and exactly-once processing guarantees" },
      { criteria: "Lakehouse Storage & Table Formats", weight: 30, description: "Iceberg/Delta metadata structures and small file compaction" },
      { criteria: "Idempotency & Data Quality", weight: 20, description: "Preventing duplicate writes and schema drift across downstream consumers" },
      { criteria: "System Scalability", weight: 15, description: "Partitioning boundaries and backpressure mitigation" },
    ],
  },

  "software-engineering": {
    id: "software-engineering",
    name: "Software Engineering",
    track: "Core Computer Science, Algorithms & Clean Architecture",
    description: "Algorithmic efficiency, clean code design patterns, modular domain modeling, comprehensive test pyramids, and system reliability.",
    coreCompetencies: [
      "Advanced Data Structures & Big-O Time/Space Complexity",
      "Design Patterns (SOLID, Factory, Strategy, Observer, Decorator)",
      "Clean Architecture & Domain-Driven Design (DDD)",
      "Test-Driven Development (TDD) & Property-Based Testing",
      "API Contract Design (Idempotency, Backward Compatibility)",
      "Refactoring Legacy Code & Tech Debt Remediation",
    ],
    subDisciplines: ["Algorithms & Data Structures", "Design Patterns", "Domain Modeling", "Testing & Verification", "Maintainability"],
    expectedConcepts: {
      associate: ["Arrays, HashMaps, Linked Lists", "Big-O notation", "Unit tests", "Basic recursion", "Git workflow"],
      senior: ["Dynamic programming", "Trie & Graph traversal", "Dependency injection", "Refactoring code smells", "Contract testing"],
      staff: ["Enterprise DDD aggregate roots", "Extensible plugin architectures", "Static analysis & architectural linters"],
      executive: ["Engineering standard excellence", "Mentorship pipelines", "Technical debt governance & prioritization"],
    },
    sampleCodingChallenges: [
      { title: "Design Extensible Plugin System with Dynamic Dependency Resolution", focus: "SOLID principles & inversion of control", durationMinutes: 15 },
      { title: "Implement Concurrent LRU Cache with O(1) Eviction", focus: "Doubly linked list & synchronization", durationMinutes: 12 },
    ],
    sampleCrisisScenarios: [
      {
        title: "P0 REGRESSION: Critical Security Flaw in Core Auth Serializer",
        severity: "P0",
        durationMinutes: 8,
        blastRadius: "Remote code execution potential across 100% of customer API endpoints",
        incidentType: "Unsafe Deserialization Vulnerability",
      },
    ],
    evaluationRubrics: [
      { criteria: "Algorithmic Precision & Efficiency", weight: 35, description: "Optimal time/space complexity and edge case identification" },
      { criteria: "Architecture & Clean Code", weight: 30, description: "Modular abstractions, readability, and design pattern mastery" },
      { criteria: "Testing & Code Reliability", weight: 20, description: "Defensive programming and boundary validation" },
      { criteria: "Clarity of Thought", weight: 15, description: "Structured problem breakdown and collaborative explanation" },
    ],
  },
};
