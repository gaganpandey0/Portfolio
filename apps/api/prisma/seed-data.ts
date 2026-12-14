import type {
  ArchitectureDiagram,
  CaseStudyContent,
  PortfolioSectionKey,
  RichTextDoc,
} from '@gp/shared';

// Deterministic UUID constants so repeated seed runs are 100% idempotent
export const SEED_IDS = {
  profile: '10000000-0000-4000-8000-000000000001',
  socialLinks: {
    github: '10000000-0000-4000-8000-000000000101',
    linkedin: '10000000-0000-4000-8000-000000000102',
    leetcode: '10000000-0000-4000-8000-000000000103',
    email: '10000000-0000-4000-8000-000000000104',
  },
  experience: {
    virim: '20000000-0000-4000-8000-000000000001',
    achievements: {
      pagination: '20000000-0000-4000-8000-000000000101',
      githubGovernance: '20000000-0000-4000-8000-000000000102',
      etlAutomation: '20000000-0000-4000-8000-000000000103',
    },
    contributions: {
      strive2: '20000000-0000-4000-8000-000000000201',
      homeguard: '20000000-0000-4000-8000-000000000202',
      constructops: '20000000-0000-4000-8000-000000000203',
      pms: '20000000-0000-4000-8000-000000000204',
      githubAdmin: '20000000-0000-4000-8000-000000000205',
    },
  },
  education: {
    acropolis: '30000000-0000-4000-8000-000000000001',
  },
  certifications: {
    introCyber: '40000000-0000-4000-8000-000000000001',
    threatMgmt: '40000000-0000-4000-8000-000000000002',
  },
  achievements: {
    metricApis: '50000000-0000-4000-8000-000000000001',
    metricReposManaged: '50000000-0000-4000-8000-000000000002',
    metricDevsSupported: '50000000-0000-4000-8000-000000000003',
    metricRecordsOptimized: '50000000-0000-4000-8000-000000000004',
    metricReposMigrated: '50000000-0000-4000-8000-000000000005',
    metricLeetcode: '50000000-0000-4000-8000-000000000006',
    hackathonKriyeta: '50000000-0000-4000-8000-000000000101',
    badge50Day: '50000000-0000-4000-8000-000000000102',
    badge100Day: '50000000-0000-4000-8000-000000000103',
    badge200Solved: '50000000-0000-4000-8000-000000000104',
  },
  interests: {
    chess: '60000000-0000-4000-8000-000000000001',
    indore: '60000000-0000-4000-8000-000000000002',
    journey: '60000000-0000-4000-8000-000000000003',
  },
  learning: {
    systemDesign: '61000000-0000-4000-8000-000000000001',
    distributedJobs: '61000000-0000-4000-8000-000000000002',
    cloudSecurity: '61000000-0000-4000-8000-000000000003',
  },
} as const;

export const SKILL_CATEGORIES_SEED = [
  {
    name: 'Programming Languages',
    slug: 'programming-languages',
    description:
      'Core languages used across backend services, frontend apps, and database queries.',
    displayOrder: 1,
    skills: [
      { name: 'C#', slug: 'c-sharp', iconKey: 'code', displayOrder: 1 },
      { name: 'JavaScript', slug: 'javascript', iconKey: 'file-code', displayOrder: 2 },
      { name: 'TypeScript', slug: 'typescript', iconKey: 'file-code-2', displayOrder: 3 },
      { name: 'SQL', slug: 'sql', iconKey: 'database', displayOrder: 4 },
    ],
  },
  {
    name: 'Frontend Development',
    slug: 'frontend',
    description: 'Modern component architectures, responsive layouts, and accessible interfaces.',
    displayOrder: 2,
    skills: [
      { name: 'React.js', slug: 'react', iconKey: 'atom', displayOrder: 1 },
      { name: 'Angular', slug: 'angular', iconKey: 'shield', displayOrder: 2 },
      { name: 'HTML5', slug: 'html', iconKey: 'code-2', displayOrder: 3 },
      { name: 'CSS3', slug: 'css', iconKey: 'palette', displayOrder: 4 },
      { name: 'Tailwind CSS', slug: 'tailwind-css', iconKey: 'wind', displayOrder: 5 },
      { name: 'Bootstrap', slug: 'bootstrap', iconKey: 'layout', displayOrder: 6 },
      { name: 'React Native', slug: 'react-native', iconKey: 'react', displayOrder: 7 },
    ],
  },
  {
    name: 'Backend Development',
    slug: 'backend',
    description: 'API design, authentication, business logic, and scalable server runtimes.',
    displayOrder: 3,
    skills: [
      { name: '.NET', slug: 'dotnet', iconKey: 'server', displayOrder: 1 },
      {
        name: 'ASP.NET Core Web API',
        slug: 'aspnet-core-web-api',
        iconKey: 'webhook',
        displayOrder: 2,
      },
      { name: 'Node.js', slug: 'nodejs', iconKey: 'cpu', displayOrder: 3 },
      { name: 'Express.js', slug: 'expressjs', iconKey: 'route', displayOrder: 4 },
      { name: 'REST APIs', slug: 'rest-apis', iconKey: 'network', displayOrder: 5 },
      { name: 'Socket.IO', slug: 'socket-io', iconKey: 'radio', displayOrder: 6 },
      {
        name: 'Third-Party API Integration',
        slug: 'api-integration',
        iconKey: 'plug',
        displayOrder: 7,
      },
    ],
  },
  {
    name: 'Databases & ORM',
    slug: 'databases',
    description:
      'Relational and document databases, indexing, query optimization, and schema design.',
    displayOrder: 4,
    skills: [
      { name: 'PostgreSQL', slug: 'postgresql', iconKey: 'database', displayOrder: 1 },
      { name: 'SQL Server', slug: 'sql-server', iconKey: 'hard-drive', displayOrder: 2 },
      { name: 'MongoDB', slug: 'mongodb', iconKey: 'layers', displayOrder: 3 },
      { name: 'MySQL', slug: 'mysql', iconKey: 'table', displayOrder: 4 },
      {
        name: 'Entity Framework Core',
        slug: 'entity-framework-core',
        iconKey: 'database',
        displayOrder: 5,
      },
      { name: 'Mongoose', slug: 'mongoose', iconKey: 'layers', displayOrder: 6 },
      {
        name: 'Database Optimization',
        slug: 'database-optimization',
        iconKey: 'gauge',
        displayOrder: 7,
      },
    ],
  },
  {
    name: 'Cloud & DevOps',
    slug: 'cloud-and-devops',
    description: 'Cloud integrations, repository governance, CI/CD automation, and code quality.',
    displayOrder: 5,
    skills: [
      { name: 'Amazon Web Services', slug: 'aws', iconKey: 'cloud', displayOrder: 1 },
      {
        name: 'Microsoft Azure',
        slug: 'azure-integrations',
        iconKey: 'cloud-cog',
        displayOrder: 2,
      },
      { name: 'Git', slug: 'git', iconKey: 'git-branch', displayOrder: 3 },
      { name: 'GitHub', slug: 'github', iconKey: 'github', displayOrder: 4 },
      { name: 'GitHub Actions', slug: 'github-actions', iconKey: 'workflow', displayOrder: 5 },
      { name: 'CI/CD', slug: 'cicd', iconKey: 'repeat', displayOrder: 6 },
      { name: 'SonarQube', slug: 'sonarqube', iconKey: 'scan-search', displayOrder: 7 },
      { name: 'Linux', slug: 'linux', iconKey: 'terminal', displayOrder: 8 },
      { name: 'Docker', slug: 'docker', iconKey: 'docker', displayOrder: 9 },
    ],
  },
  {
    name: 'Data Engineering & Background Processing',
    slug: 'data-and-background-processing',
    description:
      'Automated extraction, transformation, loading, and reliable background job scheduling.',
    displayOrder: 6,
    skills: [
      { name: 'ETL Pipelines', slug: 'etl', iconKey: 'arrow-left-right', displayOrder: 1 },
      { name: 'Quartz.NET', slug: 'quartz-net', iconKey: 'clock', displayOrder: 2 },
      { name: 'Hangfire', slug: 'hangfire', iconKey: 'flame', displayOrder: 3 },
      {
        name: '.NET Background Services',
        slug: 'dotnet-background-services',
        iconKey: 'server',
        displayOrder: 4,
      },
    ],
  },
  {
    name: 'Software Engineering',
    slug: 'engineering-concepts',
    description:
      'Foundational software design principles, access control models, and architecture.',
    displayOrder: 7,
    skills: [
      { name: 'Data Structures & Algorithms', slug: 'dsa', iconKey: 'binary', displayOrder: 1 },
      { name: 'Object-Oriented Programming', slug: 'oop', iconKey: 'box', displayOrder: 2 },
      { name: 'SOLID Principles', slug: 'solid', iconKey: 'blocks', displayOrder: 3 },
      { name: 'Role-Based Access Control', slug: 'rbac', iconKey: 'lock', displayOrder: 6 },
      { name: 'System Design', slug: 'system-design', iconKey: 'git-fork', displayOrder: 5 },
      {
        name: 'Clean Architecture',
        slug: 'clean-architecture',
        iconKey: 'layers',
        displayOrder: 4,
      },
      {
        name: 'JWT Authentication',
        slug: 'jwt-authentication',
        iconKey: 'key-round',
        displayOrder: 7,
      },
      {
        name: 'Performance Optimization',
        slug: 'performance-optimization',
        iconKey: 'gauge',
        displayOrder: 8,
      },
    ],
  },
  {
    name: 'Tools & Testing',
    slug: 'tools-testing',
    description: 'Tools used to document, inspect, and test APIs and frontend applications.',
    displayOrder: 8,
    skills: [
      { name: 'Postman', slug: 'postman', iconKey: 'send', displayOrder: 1 },
      { name: 'Swagger / OpenAPI', slug: 'swagger-openapi', iconKey: 'file-text', displayOrder: 2 },
      { name: 'Newman', slug: 'newman', iconKey: 'terminal', displayOrder: 3 },
      { name: 'Jasmine', slug: 'jasmine', iconKey: 'flower', displayOrder: 4 },
      { name: 'Karma', slug: 'karma', iconKey: 'test-tube', displayOrder: 5 },
    ],
  },
] as const;

export const SKILL_DESCRIPTIONS_SEED: Record<string, string> = {
  'c-sharp': 'Backend application development using the .NET ecosystem.',
  javascript: 'Full-stack web application development.',
  typescript: 'Type-safe frontend and backend application development.',
  sql: 'Relational database queries, data manipulation and query optimization.',
  react: 'Component-based frontend development and interactive user interfaces.',
  angular: 'Structured frontend development for enterprise applications.',
  html: 'Semantic and accessible web page structure.',
  css: 'Responsive layouts, styling and user interface animations.',
  'tailwind-css': 'Utility-first styling and responsive interface development.',
  bootstrap: 'Responsive frontend components and layouts.',
  'react-native': 'Cross-platform mobile application development.',
  dotnet: 'Backend services and business application development using C# and .NET.',
  'aspnet-core-web-api':
    'RESTful API development, middleware, authentication and backend business logic.',
  nodejs: 'Server-side JavaScript and asynchronous backend services.',
  expressjs: 'REST API development, routing and middleware implementation.',
  'rest-apis':
    'Design and development of RESTful services with validation, pagination and authentication.',
  'socket-io': 'Real-time client-server communication.',
  'api-integration':
    'Integration of cloud services, payment gateways, storage APIs and external platforms.',
  postgresql: 'Relational database design, querying and application data management.',
  'sql-server': 'Enterprise relational databases, indexing and query performance optimization.',
  mongodb: 'Document-oriented database modeling and application data management.',
  mysql: 'Relational database management and SQL queries.',
  'entity-framework-core':
    'Object-relational mapping, LINQ queries and database migrations in .NET applications.',
  mongoose: 'MongoDB schema modeling and data access in Node.js applications.',
  'database-optimization':
    'Query optimization, indexing and cursor-based pagination for large datasets.',
  aws: 'Experience with EC2 deployment, S3 storage and AWS security service integrations.',
  'azure-integrations':
    'Azure service integrations for cloud security and compliance applications.',
  git: 'Version control, branching strategies and collaborative development.',
  github: 'Repository management, organization administration and developer collaboration.',
  'github-actions': 'Automated build, testing, code analysis and deployment workflows.',
  cicd: 'Continuous integration and delivery workflow automation.',
  sonarqube: 'Static code analysis, code quality monitoring and quality gate integration.',
  linux: 'Ubuntu server administration, application deployment and service management.',
  docker: 'Container-based development environments and database operations.',
  etl: 'Automated data extraction, transformation and loading workflows.',
  'quartz-net': 'Scheduled background jobs and automated data processing pipelines.',
  hangfire:
    'Recurring background jobs, asynchronous processing and external service synchronization.',
  'dotnet-background-services':
    'Hosted services and background task processing in .NET applications.',
  dsa: 'Algorithmic problem solving with over 200 LeetCode problems solved.',
  oop: 'Object-oriented design, encapsulation, abstraction, inheritance and polymorphism.',
  solid: 'Maintainable and extensible object-oriented software design.',
  'clean-architecture': 'Separation of concerns and maintainable application architecture.',
  'system-design':
    'Designing application components, database relationships and service interactions.',
  rbac: 'Permission-based authorization and role management.',
  'jwt-authentication': 'Token-based authentication and protected API access.',
  'performance-optimization':
    'Identifying performance bottlenecks and improving API and database response times.',
  postman: 'API development, debugging and endpoint testing.',
  'swagger-openapi': 'REST API documentation and interactive endpoint exploration.',
  newman: 'Command-line execution of Postman API test collections.',
  jasmine: 'JavaScript and Angular unit testing.',
  karma: 'Browser-based test execution for frontend applications.',
};

export const PORTFOLIO_SECTIONS_SEED: Array<{
  sectionKey: PortfolioSectionKey;
  heading: string;
  description: string;
  displayOrder: number;
  isVisible: boolean;
  showInNavigation: boolean;
}> = [
  {
    sectionKey: 'hero',
    heading: 'Introduction',
    description: 'Personal introduction, current role, resume actions, and social links.',
    displayOrder: 1,
    isVisible: true,
    showInNavigation: true,
  },
  {
    sectionKey: 'impact',
    heading: 'Engineering Impact',
    description:
      'Measured outcomes across production APIs, repository governance, and optimization.',
    displayOrder: 2,
    isVisible: true,
    showInNavigation: false,
  },
  {
    sectionKey: 'experience',
    heading: 'Professional Experience',
    description:
      'Production engineering work, platform contributions, and technical responsibilities.',
    displayOrder: 3,
    isVisible: true,
    showInNavigation: true,
  },
  {
    sectionKey: 'projects',
    heading: 'Featured Projects',
    description: 'Independent, freelance, and team software projects built end-to-end.',
    displayOrder: 4,
    isVisible: true,
    showInNavigation: true,
  },
  {
    sectionKey: 'case_studies',
    heading: 'Engineering Case Studies',
    description:
      'Deep dives into system performance, background processing, and architectural trade-offs.',
    displayOrder: 5,
    isVisible: true,
    showInNavigation: true,
  },
  {
    sectionKey: 'skills',
    heading: 'Technical Skills',
    description:
      'Languages, frameworks, databases, cloud integrations, and engineering foundations.',
    displayOrder: 6,
    isVisible: true,
    showInNavigation: false,
  },
  {
    sectionKey: 'developer_activity',
    heading: 'Developer Activity',
    description: 'GitHub repositories and LeetCode problem-solving milestones.',
    displayOrder: 7,
    isVisible: true,
    showInNavigation: false,
  },
  {
    sectionKey: 'education',
    heading: 'Education',
    description: 'Academic foundation in Information Technology.',
    displayOrder: 8,
    isVisible: true,
    showInNavigation: false,
  },
  {
    sectionKey: 'certifications',
    heading: 'Certifications',
    description: 'Verified security and engineering credentials.',
    displayOrder: 9,
    isVisible: true,
    showInNavigation: false,
  },
  {
    sectionKey: 'achievements',
    heading: 'Achievements & Badges',
    description: 'Hackathon participation and consistent problem-solving milestones.',
    displayOrder: 10,
    isVisible: true,
    showInNavigation: false,
  },
  {
    sectionKey: 'about',
    heading: 'About Me',
    description: 'Engineering journey, current learning focus, chess, and life in Indore.',
    displayOrder: 11,
    isVisible: true,
    showInNavigation: true,
  },
  {
    sectionKey: 'blog',
    heading: 'Engineering Blog',
    description: 'Technical writing on backend optimization, automation, and architecture.',
    displayOrder: 12,
    isVisible: true,
    showInNavigation: true,
  },
  {
    sectionKey: 'contact',
    heading: 'Get in Touch',
    description: 'Direct contact form and preferred channels for engineering opportunities.',
    displayOrder: 13,
    isVisible: true,
    showInNavigation: true,
  },
];

export const PAGINATION_CASE_STUDY_CONTENT: CaseStudyContent = {
  problemStatement:
    'On Strive 2.0 (a healthcare accounts receivable platform), key worklist endpoints queried tables exceeding 100,000 records using traditional OFFSET/LIMIT pagination combined with multi-column sorting and role-scoped filters. As users navigated deeper pages or applied complex saved filters, response times degraded to roughly 5–6 seconds.',
  previousImplementation:
    'The previous endpoint translated page numbers directly into SQL OFFSET (page - 1) * pageSize clauses. On large datasets, SQL Server still had to scan and discard all preceding rows before returning the requested slice, causing high logical reads and noticeable UI latency.',
  constraints: [
    'Datasets exceeding 100,000+ active healthcare claims and AR records.',
    'Strict role-based access control (RBAC) and user-saved filters had to remain accurate.',
    'API consumers (Angular frontend) needed deterministic ordering without skipping or duplicating rows during concurrent batch updates.',
    'Zero breaking changes to existing security and audit-logging guarantees.',
  ],
  proposedApproach:
    'Replace offset-based pagination with indexed-ID cursor (keyset) pagination backed by a composite covering index aligned with the primary sort order and filter predicates.',
  architecture:
    'Requests pass an opaque cursor encoding the last seen primary key ID (and sort tie-breaker) to the ASP.NET Core Web API. The query translates the cursor into a sargable WHERE id > @lastId (or < for descending) seek predicate, allowing SQL Server to jump directly into the B-tree index instead of scanning skipped rows.',
  implementation:
    '1. Analyzed execution plans in SQL Server to identify the highest-cost sort and key-lookup operators.\n2. Added composite indexes aligned with tenant/status filters and deterministic ID ordering.\n3. Updated the .NET 10 data access layer to support keyset cursor tokens (TOP (pageSize + 1) to compute hasNextPage without an expensive full COUNT(*) on every page).\n4. Preserved saved-filter serialization and RBAC predicate composition so filtered views benefit equally from index seeks.',
  tradeOffs: [
    'Random page jumping (e.g., jumping straight to page 420) is traded for consistent O(log N) next/previous navigation.',
    'Requires a deterministic, unique tie-breaker column (indexed ID) in every ORDER BY clause.',
    'Total page count is decoupled or cached separately rather than running an unindexed full-table COUNT(*) per request.',
  ],
  results:
    'Endpoint response times dropped from approximately 5–6 seconds to 1–2 seconds across 100,000+ records, eliminating deep-page timeouts and improving daily workflow responsiveness for AR analysts.',
  lessonsLearned: [
    'Always inspect actual SQL execution plans rather than assuming ORM pagination helpers scale linearly.',
    'Sargable keyset predicates paired with covering indexes provide predictable latency regardless of dataset depth.',
    'Fetching pageSize + 1 rows is a simple, reliable way to determine next-page availability without extra round-trips.',
  ],
};

export const PAGINATION_ARCHITECTURE_DIAGRAM: ArchitectureDiagram = {
  title: 'Offset vs Indexed-ID Cursor Pagination Flow',
  altText:
    'Interactive diagram comparing SQL OFFSET table scan latency (5-6s) against indexed-ID cursor B-tree seek flow (1-2s) across Angular client, ASP.NET Core Web API, RBAC Filter Builder, and SQL Server 100K+ records.',
  viewBox: { width: 800, height: 360 },
  nodes: [
    {
      id: 'client',
      label: 'Angular Client',
      sublabel: 'Saved Filters + Cursor Token',
      category: 'client',
      x: 40,
      y: 145,
      description:
        'Sends pageSize and opaque lastId cursor token from the previous response rather than an arbitrary page offset.',
    },
    {
      id: 'api',
      label: 'ASP.NET Core Web API',
      sublabel: '.NET 10 REST Endpoint',
      category: 'api',
      x: 240,
      y: 145,
      description:
        'Validates authenticated user context, decodes cursor parameters, and enforces input bounds.',
    },
    {
      id: 'rbac',
      label: 'RBAC & Filter Composer',
      sublabel: 'Sargable Predicates',
      category: 'service',
      x: 450,
      y: 70,
      description:
        'Composes role-based access predicates and user-saved filter clauses cleanly before query execution.',
    },
    {
      id: 'cursor',
      label: 'Keyset Seek Builder',
      sublabel: 'WHERE id > @lastId',
      category: 'service',
      x: 450,
      y: 220,
      description:
        'Replaces OFFSET N with a B-tree index seek and requests TOP (pageSize + 1) rows for hasNextPage.',
    },
    {
      id: 'db',
      label: 'SQL Server (100K+ Rows)',
      sublabel: 'Composite Covering Index',
      category: 'database',
      x: 650,
      y: 145,
      description:
        'Jumps directly to the cursor position via index seek, cutting response times from ~5-6s to ~1-2s.',
    },
  ],
  edges: [
    {
      id: 'e1',
      from: 'client',
      to: 'api',
      label: 'GET ?cursor=lastId&limit=50',
      animated: true,
      stepOrder: 1,
    },
    {
      id: 'e2',
      from: 'api',
      to: 'rbac',
      label: 'Apply RBAC & saved filters',
      animated: true,
      stepOrder: 2,
    },
    {
      id: 'e3',
      from: 'api',
      to: 'cursor',
      label: 'Apply keyset predicate',
      animated: true,
      stepOrder: 3,
    },
    {
      id: 'e4',
      from: 'rbac',
      to: 'db',
      label: 'Filtered index scope',
      animated: true,
      stepOrder: 4,
    },
    {
      id: 'e5',
      from: 'cursor',
      to: 'db',
      label: 'Index Seek (1-2s)',
      animated: true,
      stepOrder: 5,
    },
  ],
  steps: [
    {
      step: 1,
      title: '1. Cursor Request',
      description:
        'Angular sends the last seen record cursor and saved filter parameters to the .NET 10 API.',
      highlightNodeIds: ['client', 'api'],
      highlightEdgeIds: ['e1'],
    },
    {
      step: 2,
      title: '2. RBAC & Saved Filter Composition',
      description:
        'The backend applies authenticated user permissions and saved filters as index-friendly predicates.',
      highlightNodeIds: ['api', 'rbac'],
      highlightEdgeIds: ['e2'],
    },
    {
      step: 3,
      title: '3. Keyset Seek Generation',
      description:
        'Instead of OFFSET scanning thousands of discarded rows, the query seeks directly from @lastId.',
      highlightNodeIds: ['api', 'cursor'],
      highlightEdgeIds: ['e3'],
    },
    {
      step: 4,
      title: '4. Composite Index Seek in SQL Server',
      description:
        'SQL Server locates the slice across 100,000+ records in 1-2s (down from 5-6s) and returns nextCursor.',
      highlightNodeIds: ['rbac', 'cursor', 'db'],
      highlightEdgeIds: ['e4', 'e5'],
    },
  ],
};

export const DRAFT_CASE_STUDIES_SEED: Array<{
  slug: string;
  title: string;
  summary: string;
  engineeringDomain: string;
  linkType: 'constructops' | 'homeguard' | 'githubAdmin' | 'happyHome' | 'gpStudio';
  contentJson: CaseStudyContent;
  skillSlugs: string[];
}> = [
  {
    slug: 'automated-etl-pipelines-quartz',
    title: 'Automated ETL Pipelines Using Quartz.NET',
    summary:
      'Designing scheduled data extraction, transformation, and loading workflows in ConstructOps with Quartz.NET and AWS S3.',
    engineeringDomain: 'Data Engineering & Background Processing',
    linkType: 'constructops',
    contentJson: {
      problemStatement:
        'Construction reporting required periodic synchronization from heterogeneous sources into structured storage without blocking user-facing APIs.',
      proposedApproach:
        'Implement idempotent Quartz.NET scheduled jobs that extract source data, apply deterministic transformations, persist artifacts to AWS S3, and update reporting tables.',
    },
    skillSlugs: ['dotnet', 'aspnet-core-web-api', 'etl', 'quartz-net', 'aws', 'sql-server'],
  },
  {
    slug: 'cloud-security-compliance-integrations',
    title: 'Cloud Security & Compliance Integrations',
    summary:
      'Unifying Dependabot, AWS Inspector, Azure, and GitHub security telemetry into scheduled Hangfire sync pipelines for HomeGuard.',
    engineeringDomain: 'Cloud Security & Integrations',
    linkType: 'homeguard',
    contentJson: {
      problemStatement:
        'Security posture findings across AWS Inspector, Azure, and GitHub Dependabot lived in disconnected consoles, slowing compliance reviews.',
      proposedApproach:
        'Build Hangfire-scheduled synchronization workers in .NET 10 persisting normalized findings into PostgreSQL for unified compliance visibility.',
    },
    skillSlugs: [
      'react',
      'dotnet',
      'postgresql',
      'hangfire',
      'aws',
      'azure-integrations',
      'github',
    ],
  },
  {
    slug: 'github-organization-migration-governance',
    title: 'GitHub Organization Migration & Governance',
    summary:
      'Migrating ~100 repositories and standardizing branch protection, CODEOWNERS, CI/CD, and SonarQube across ~150 repositories and ~65 developers.',
    engineeringDomain: 'DevOps & Engineering Governance',
    linkType: 'githubAdmin',
    contentJson: {
      problemStatement:
        'Rapid team growth across ~150 repositories required consistent access controls, code ownership reviews, secret hygiene, and automated quality gates.',
      proposedApproach:
        'Standardize repository migration checklists, enforce branch protection and CODEOWNERS, centralize org secrets, and integrate GitHub Actions with SonarQube.',
    },
    skillSlugs: ['git', 'github', 'github-actions', 'cicd', 'sonarqube'],
  },
  {
    slug: 'property-matchmaking-business-logic',
    title: 'Property Matchmaking Business Logic',
    summary:
      'Structuring automated client-to-property matchmaking, site visit scheduling, and commission workflows in Happy Home Rental Service.',
    engineeringDomain: 'Full-Stack Business Logic',
    linkType: 'happyHome',
    contentJson: {
      problemStatement:
        'Brokerage staff manually cross-referenced client requirements against available inventory, causing missed matches and delayed site visits.',
      proposedApproach:
        'Model structured preference attributes in MongoDB and build Express.js matching pipelines with RBAC-gated client galleries and commission tracking.',
    },
    skillSlugs: ['react', 'nodejs', 'expressjs', 'mongodb', 'rbac'],
  },
  {
    slug: 'building-gp-studio-pern',
    title: 'Building GP Studio Using PERN',
    summary:
      'Architecting a draft-isolated CMS, privacy-conscious first-party analytics pipeline, and interactive portfolio using PostgreSQL, Express, React, and Prisma.',
    engineeringDomain: 'Full-Stack System Architecture',
    linkType: 'gpStudio',
    contentJson: {
      problemStatement:
        'Static portfolios require code changes for every update, while naive CMS implementations leak unpublished drafts or compromise visitor privacy.',
      proposedApproach:
        'Separate working drafts from immutable ContentRevision snapshots, enforce strict Zod contracts, and implement consent-gated cookieless-IP analytics.',
    },
    skillSlugs: ['postgresql', 'expressjs', 'react', 'nodejs', 'typescript', 'system-design'],
  },
];

export const DRAFT_BLOG_POSTS_SEED: Array<{
  slug: string;
  title: string;
  excerpt: string;
  categorySlug: string;
  tagSlugs: string[];
  readingTime: number;
  contentJson: RichTextDoc;
}> = [
  {
    slug: 'offset-vs-cursor-based-pagination',
    title: 'Offset vs Cursor-Based Pagination',
    excerpt:
      'Why SQL OFFSET degrades on deep pages and how indexed-ID keyset pagination keeps latency predictable past 100,000+ rows.',
    categorySlug: 'backend-engineering',
    tagSlugs: ['pagination', 'sql'],
    readingTime: 6,
    contentJson: {
      text: 'Draft outline: Comparing OFFSET/LIMIT execution plans with indexed-ID keyset cursor seeks on large relational tables.',
      html: '<p>Draft outline: Comparing OFFSET/LIMIT execution plans with indexed-ID keyset cursor seeks on large relational tables.</p>',
    },
  },
  {
    slug: 'understanding-dynamic-rbac',
    title: 'Understanding Dynamic RBAC',
    excerpt:
      'Designing maintainable role-based access control that composes cleanly with API filters and UI capability checks.',
    categorySlug: 'architecture',
    tagSlugs: ['rbac'],
    readingTime: 5,
    contentJson: {
      text: 'Draft outline: Structuring permission scopes, server-side enforcement, and query-level filtering.',
      html: '<p>Draft outline: Structuring permission scopes, server-side enforcement, and query-level filtering.</p>',
    },
  },
  {
    slug: 'building-etl-pipelines-using-quartz-net',
    title: 'Building ETL Pipelines Using Quartz.NET',
    excerpt:
      'Lessons from scheduling reliable extraction, transformation, and loading workflows with Quartz.NET and cloud object storage.',
    categorySlug: 'backend-engineering',
    tagSlugs: ['quartz-net'],
    readingTime: 7,
    contentJson: {
      text: 'Draft outline: Idempotent job triggers, retry boundaries, and decoupled reporting pipelines in ConstructOps.',
      html: '<p>Draft outline: Idempotent job triggers, retry boundaries, and decoupled reporting pipelines in ConstructOps.</p>',
    },
  },
  {
    slug: 'managing-github-repositories-at-scale',
    title: 'Managing GitHub Repositories at Scale',
    excerpt:
      'Practical governance patterns for branch protection, CODEOWNERS, org secrets, GitHub Actions, and SonarQube across 150 repositories.',
    categorySlug: 'devops-governance',
    tagSlugs: ['github'],
    readingTime: 6,
    contentJson: {
      text: 'Draft outline: Standardizing repository hygiene, access permissions, and automated quality gates for ~65 developers.',
      html: '<p>Draft outline: Standardizing repository hygiene, access permissions, and automated quality gates for ~65 developers.</p>',
    },
  },
  {
    slug: 'building-a-dynamic-portfolio-using-pern',
    title: 'Building a Dynamic Portfolio Using PERN',
    excerpt:
      'How GP Studio combines PostgreSQL, Prisma revision snapshots, Express security middleware, and React 19 without over-engineering.',
    categorySlug: 'architecture',
    tagSlugs: ['pern'],
    readingTime: 8,
    contentJson: {
      text: 'Draft outline: Designing a modular monolith with draft isolation, cookie-based auth, and privacy-first analytics.',
      html: '<p>Draft outline: Designing a modular monolith with draft isolation, cookie-based auth, and privacy-first analytics.</p>',
    },
  },
];
