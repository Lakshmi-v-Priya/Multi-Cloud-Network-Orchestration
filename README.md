# LLM-Driven Cost-Aware Intent-Based Multi-Cloud Network Orchestration

A research-oriented full-stack platform that translates natural-language
cloud infrastructure requirements into structured intent, compares
multi-cloud resource options, estimates costs, presents optimization
recommendations, and prepares infrastructure configurations.

> **Project status:** Active development. AWS is the first provider
> being integrated for infrastructure discovery. AWS EC2 On-Demand
> pricing is retrieved through the AWS Price List API. Azure and GCP
> pricing currently use demonstration estimates. Several infrastructure
> integrations remain planned.

**GitHub:**
https://github.com/Lakshmi-v-Priya/Multi-Cloud-Network-Orchestration

## Table of Contents

-   [Overview](#overview)
-   [Problem Statement](#problem-statement)
-   [Objectives](#objectives)
-   [Example Use Case](#example-use-case)
-   [Workflow](#workflow)
-   [Architecture](#architecture)
-   [Modules and Features](#modules-and-features)
-   [Technology Stack](#technology-stack)
-   [Repository Structure](#repository-structure)
-   [Implementation Status](#implementation-status)
-   [Setup and Installation](#setup-and-installation)
-   [Configuration](#configuration)
-   [Running the Application](#running-the-application)
-   [Testing](#testing)
-   [Security](#security)
-   [Limitations](#limitations)
-   [Future Enhancements](#future-enhancements)
-   [Research Direction](#research-direction)
-   [License](#license)

------------------------------------------------------------------------

## Overview

Planning infrastructure across multiple cloud providers requires
knowledge of provider-specific compute, storage, networking, pricing,
and configuration models. Comparing AWS, Microsoft Azure, and Google
Cloud Platform (GCP) can be difficult when workloads have cost,
availability, performance, regional, and security requirements.

This project explores an intent-based approach. A user describes a
workload in natural language. The application processes the request into
structured infrastructure requirements, compares supported resource
options, estimates costs using available pricing data, and presents
analysis and recommendations. The platform also includes Terraform
configuration generation and validation, a model-based Digital Twin
simulation workflow, and an AWS-focused Infrastructure Analyzer.

The application supports infrastructure planning and decision-making.
Generated configurations and recommendations must be reviewed before
deployment or infrastructure changes.

## Problem Statement

Cloud infrastructure planning presents several challenges:

-   Cloud providers expose different services, resource types, APIs, and
    configuration models.
-   Selecting appropriate compute, storage, and networking resources
    requires provider-specific knowledge.
-   Comparing costs across providers is difficult when pricing units and
    assumptions differ.
-   Data transfer, regions, latency, bandwidth, availability, and
    security constraints affect deployment suitability and cost.
-   Infrastructure-as-code files can be difficult to prepare and
    validate.
-   Infrastructure inventory and cost visibility require authorized
    cloud account, billing, and monitoring integrations.

This project brings several planning and analysis steps together in a
single intent-driven workflow.

## Objectives

1.  Accept infrastructure requirements in natural language.
2.  Convert user intent into structured technical requirements.
3.  Identify candidate compute, storage, and networking resources.
4.  Compare available resource options across AWS, Azure, and GCP.
5.  Estimate infrastructure costs using available pricing information.
6.  Consider budget, availability, performance, region, and networking
    constraints.
7.  Generate Terraform configuration and validate it before deployment.
8.  Present optimization recommendations based on the implemented
    analysis logic.
9.  Support infrastructure visibility and AWS resource discovery.
10. Provide model-based Digital Twin generation and simulation.

## Example Use Case

A user may request:

> I need to host an e-commerce application for approximately 10,000
> daily users. It should be secure, highly available, and
> cost-effective, with a limited monthly budget.

The intended workflow is to identify workload needs, derive structured
requirements, map them to candidate resources, compare supported
provider options, estimate costs, and present a plan for review. Actual
recommendations depend on supported resource data, the configured AI
service, pricing coverage, and implemented analysis rules.

## Workflow

``` mermaid
flowchart TD
    A[User enters natural-language requirements] --> B[React Frontend]
    B --> C[FastAPI Backend]
    C --> D[AI Intent Processing]
    D --> E[Structured Infrastructure Intent]
    E --> F[Validation and Resource Mapping]
    F --> G[AWS Resource Options]
    F --> H[Azure Resource Options]
    F --> I[GCP Resource Options]
    G --> J[Cost and Resource Comparison]
    H --> J
    I --> J
    J --> K[Optimization Analysis and Recommendations]
    K --> L[Terraform Configuration Generation]
    L --> M[Terraform Validation]
    K --> N[Digital Twin Model and Simulation]
    O[AWS Infrastructure Discovery] --> P[Infrastructure Analysis]
    P --> N
    M --> Q[Dashboard and Results]
    N --> Q
    K --> Q
```

### Workflow stages

1.  **Requirement input:** The user describes the application, workload,
    expected usage, budget, availability, and constraints.
2.  **Intent processing:** The configured AI integration extracts
    structured infrastructure requirements.
3.  **Validation:** The application checks the received data using its
    schemas and implemented validation logic.
4.  **Resource mapping and comparison:** Requirements are mapped to
    supported candidate resources and provider options.
5.  **Cost analysis:** Available pricing information is used to
    calculate estimates with assumptions and exclusions.
6.  **Optimization analysis:** The application presents recommendations
    according to the current implementation.
7.  **Configuration:** Terraform configuration can be generated for
    review.
8.  **Validation:** Generated Terraform configuration is validated
    without executing `terraform apply`.
9.  **Infrastructure analysis:** The AWS-focused analyzer supports the
    currently implemented discovery workflow.
10. **Digital Twin:** A model can be generated from a saved intent and
    used for simulation runs.

## Architecture

The application follows a frontend/backend architecture.

``` mermaid
flowchart TB
    subgraph FE[Frontend - React and Vite]
      UI[Dashboard and User Interface]
      PAGES[Intents, Comparison, Cost Analysis]
      MORE[Optimization, Networking, Analyzer, Digital Twin]
    end

    subgraph BE[Backend - FastAPI]
      AUTH[Authentication and Authorization]
      INTENT[Intent Management and AI Processing]
      COMP[Resource Comparison and Cost Analysis]
      OPT[Optimization and Orchestration]
      TF[Terraform Generation and Validation]
      AWS[AWS Connection and EC2 Discovery]
      TWIN[Digital Twin and Simulation]
    end

    DB[(PostgreSQL)]
    CLOUD[Cloud Provider APIs and Pricing Sources]
    AI[Configured Gemini API]
    TERRAFORM[Terraform CLI]

    FE -->|HTTP / JSON| BE
    AUTH --> DB
    INTENT --> AI
    INTENT --> DB
    COMP --> CLOUD
    COMP --> DB
    OPT --> DB
    TF --> TERRAFORM
    AWS --> CLOUD
    AWS --> DB
    TWIN --> DB
```

### Backend API organization

The FastAPI backend organizes routes by responsibility. Existing API
areas include authentication, users, intent management, AI intent
processing, comparison, cost analysis, optimization, orchestration,
network topology, AWS connection, EC2 discovery, AWS pricing, cloud
accounts, and Digital Twin operations. API routes are organized under
`/api/v1`. Refer to the running Swagger documentation for the exact
routes exposed by the current code.

## Modules and Features

### 1. Authentication and User Management

-   User registration and login.
-   JWT-based authentication and refresh-session support.
-   Role-based access with `admin`, `developer`, and `viewer` roles.
-   Protected frontend routes and backend dependencies.

### 2. Infrastructure Intent Management

-   Accepts infrastructure requirements from users.
-   Stores and retrieves infrastructure intent records.
-   Provides saved intent data for comparison, cost analysis,
    optimization, and Digital Twin workflows.

### 3. AI-Based Intent Processing

-   Accepts natural-language infrastructure descriptions.
-   Uses a configurable Gemini API integration for intent processing.
-   Converts user descriptions into structured infrastructure
    requirements.

Interpretation quality depends on the configured AI service and backend
implementation. AI output should be validated before downstream use.

### 4. Multi-Cloud Resource Comparison

-   Compares candidate infrastructure resources across supported
    provider options.
-   Helps users evaluate resource choices against workload requirements.
-   Provides a foundation for cost-aware provider selection.

Provider data coverage is not equivalent across AWS, Azure, and GCP.

### 5. Cost Analysis and AWS Pricing

-   Provides infrastructure cost analysis based on saved requirements.
-   Integrates the AWS EC2 On-Demand Price List API for supported
    instance types and regions.
-   Presents estimates using available pricing data.

An estimate is not an invoice or actual cloud billing data. Estimates
may exclude storage, data transfer, taxes, discounts, support, and other
charges unless explicitly included.

### 6. Optimization Recommendations

-   Provides recommendations based on the available intent and analysis
    logic.
-   Helps users inspect potential improvements to resource selection and
    cost.
-   Recommendations are decision support and should be reviewed before
    implementation.

The exact recommendation rules depend on the current source-code
implementation; this README does not claim that a complete autonomous
optimization engine is implemented.

### 7. Networking and Orchestration

-   Includes network topology and infrastructure planning functionality.
-   Includes an orchestration workflow that prepares infrastructure
    configuration steps.
-   Provides a foundation for more advanced intent-driven network
    orchestration.

### 8. Terraform Generation and Validation

-   Generates Terraform configuration through the existing configuration
    workflow.
-   Validates generated configuration in an isolated temporary working
    directory.
-   Does not run `terraform apply`.

**Terraform validation is not deployment.** It does not create, modify,
or delete cloud resources.

### 9. Cloud Digital Twin

-   Generates a Digital Twin model from a saved infrastructure intent.
-   Stores generated twin records for the requesting user.
-   Supports simulation runs and retrieval of simulation results.

The current Digital Twin is a model-and-simulation capability. It is
**not** continuously synchronized with live cloud resources or real-time
telemetry.

### 10. AWS Infrastructure Analyzer - In Progress

Implemented foundation:

-   AWS Infrastructure Analyzer frontend page.
-   AWS connection and EC2 discovery workflow using a local AWS CLI
    profile.
-   AWS region discovery and multi-region EC2 instance discovery.
-   Cloud-account database model.
-   Authenticated cloud-account registration, listing, and deletion API.
-   Cloud-account records associated with the authenticated user.
-   Newly registered cloud accounts have a `pending` connection status.

Planned capabilities include customer-account connection through AWS STS
`AssumeRole`, identity verification, expanded resource discovery,
CloudWatch metrics, Cost Explorer billing analysis, waste detection, and
report exports.

## Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  Frontend                React                   User interface and
                                                  application pages

  Frontend tooling        Vite                    Development server and
                                                  build tooling

  Styling                 Tailwind CSS            Responsive interface
                                                  styling

  Routing                 React Router            Navigation and
                                                  protected routes

  API client              Axios                   Frontend-to-backend
                                                  HTTP communication

  Charts                  Recharts                Data visualization

  Backend                 Python, FastAPI         REST API and
                                                  application logic

  Validation              Pydantic                Request and response
                                                  validation

  ORM                     SQLAlchemy              Database models and
                                                  queries

  Database                PostgreSQL              Persistent application
                                                  data

  Authentication          JWT and refresh         Authenticated access
                          sessions                

  Cloud SDK               Boto3                   AWS API integration

  Cloud pricing           AWS Price List API      AWS EC2 On-Demand price
                                                  lookup

  Infrastructure as Code  Terraform               Infrastructure
                                                  configuration and
                                                  validation

  AI integration          Configurable Gemini API Natural-language intent
                                                  processing
  -----------------------------------------------------------------------

## Repository Structure

The following is a simplified structure based on the documented project
layout. Files and folders may change during development.

``` text
Multi-Cloud-Network-Orchestration/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth.py
│   │   │   ├── users.py
│   │   │   ├── intent.py
│   │   │   ├── ai_intent.py
│   │   │   ├── comparison.py
│   │   │   ├── cost_analysis.py
│   │   │   ├── optimization.py
│   │   │   ├── orchestration.py
│   │   │   ├── network_topology.py
│   │   │   ├── aws_connection.py
│   │   │   ├── ec2_discovery.py
│   │   │   ├── aws_pricing.py
│   │   │   ├── cloud_accounts.py
│   │   │   └── digital_twin.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   ├── dependencies.py
│   │   │   ├── security.py
│   │   │   └── init_db.py
│   │   ├── models/
│   │   │   ├── user.py
│   │   │   ├── intent.py
│   │   │   ├── cloud_account.py
│   │   │   ├── digital_twin.py
│   │   │   └── simulation_run.py
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── scripts/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── main.tf
└── README.md
```

## Implementation Status

  -----------------------------------------------------------------------
  Capability                          Current status
  ----------------------------------- -----------------------------------
  React frontend and FastAPI backend  Implemented

  PostgreSQL and SQLAlchemy           Implemented

  Authentication and role-based       Implemented
  access                              

  Infrastructure intent management    Implemented

  AI intent processing                Implemented; depends on configured
                                      AI service

  Multi-cloud resource comparison     Implemented; provider data coverage
                                      varies

  Cost analysis                       Implemented as analysis and
                                      estimation

  AWS EC2 On-Demand pricing           Implemented through AWS Price List
                                      API

  Azure and GCP live pricing          Not implemented; demonstration
                                      estimates are used

  Optimization recommendations        Existing implementation; logic
                                      depends on current rules

  Terraform generation and validation Implemented; validation does not
                                      deploy

  Digital Twin model and simulation   Implemented as a model/simulation
                                      workflow

  AWS EC2 discovery                   Implemented using local
                                      `multicloud` CLI profile

  Customer cloud-account registry     Implemented: registration, listing,
                                      and deletion API

  Customer-specific AWS IAM role      Planned
  connection                          

  EBS, S3, RDS, and network-resource  Planned
  discovery                           

  CloudWatch utilization analysis     Planned

  Cost Explorer actual billing        Planned
  analysis                            

  Full waste detection and report     Planned
  exports                             
  -----------------------------------------------------------------------

### AWS account connection clarification

The current AWS connection and EC2 discovery workflow uses a local AWS
CLI profile named `multicloud`. This supports local development and
testing. It does **not** mean that a registered customer's AWS account
has been connected.

The customer-account workflow is intended to use cross-account IAM role
assumption through AWS STS. Until that integration is implemented and
verified, newly registered accounts remain pending and must not be
represented as connected.

### Pricing clarification

-   AWS EC2 prices from the Price List API are used for estimates.
-   Azure and GCP values are demonstration estimates at this stage.
-   Actual billed costs require an authorized billing integration such
    as AWS Cost Explorer.
-   Estimates may exclude storage, data transfer, taxes, discounts,
    support, and other charges unless explicitly included.

## Setup and Installation

### Prerequisites

-   Python 3.10 or a compatible version supported by backend
    dependencies.
-   Node.js and npm.
-   PostgreSQL.
-   Git.
-   Terraform, if you want to run the Terraform validation workflow.
-   AWS CLI and Boto3 credentials only if you want to test the existing
    AWS development integration.

### 1. Clone the repository

``` bash
git clone https://github.com/Lakshmi-v-Priya/Multi-Cloud-Network-Orchestration.git
cd Multi-Cloud-Network-Orchestration
```

### 2. Set up the backend

``` powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create the backend `.env` file using the configuration required by the
current backend settings. See [Configuration](#configuration).

Initialize database tables using the project's initialization module:

``` powershell
python -m app.core.init_db
```

Start the backend:

``` powershell
uvicorn app.main:app --reload
```

Backend address: `http://127.0.0.1:8000`

Interactive API documentation: `http://127.0.0.1:8000/docs`

### 3. Set up the frontend

Open a second terminal:

``` powershell
cd frontend
npm install
```

Create the frontend environment file if required:

``` env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Start the frontend:

``` powershell
npm run dev
```

Vite will print the local frontend URL, commonly
`http://localhost:5173`.

## Configuration

Do not commit `.env` files, passwords, JWT secrets, API keys, AWS
credentials, or refresh tokens.

### Backend environment variables

The following are example variable names documented for this project.
Confirm the exact names and required settings in the current backend
configuration before running the application.

``` env
DATABASE_URL=postgresql+psycopg://<username>:<password>@localhost:5432/<database_name>

JWT_SECRET_KEY=<strong-random-secret>
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

DEBUG=False
FRONTEND_URL=http://localhost:5173

GEMINI_API_KEY=<your-ai-provider-key>
```

Use values appropriate to your local environment. Do not put real
secrets in source control or public documentation.

### Frontend environment variables

``` env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Variables prefixed with `VITE_` are exposed to the browser. Never put
private API keys or cloud credentials in frontend environment variables.

## Running the Application

Run the backend and frontend in separate terminals.

**Terminal 1 - Backend**

``` powershell
cd backend
.\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload
```

**Terminal 2 - Frontend**

``` powershell
cd frontend
npm run dev
```

Open the frontend URL printed by Vite. Use FastAPI Swagger at
`http://127.0.0.1:8000/docs` to inspect and test backend endpoints.

## Testing

### Backend import check

Run from the `backend` directory with the virtual environment activated:

``` powershell
python -c "from app.main import app; print('Backend application imported successfully')"
```

### List registered API paths

``` powershell
python -c "from app.main import app; print('\n'.join(app.openapi()['paths'].keys()))"
```

### Frontend production build

Run from the `frontend` directory:

``` powershell
npm run build
```

### API testing

Use the Swagger UI at `http://127.0.0.1:8000/docs`. Authenticate before
testing protected endpoints. Do not share access tokens, passwords, or
cloud credentials in screenshots or issue reports.

## Security

-   Protected API endpoints require authentication.
-   Role checks are used for restricted application functionality.
-   Cloud-account records are associated with the authenticated user.
-   Cloud-account list and delete operations are scoped to the current
    user.
-   Do not store cloud access keys or secret keys in the frontend or
    application database.
-   Prefer read-only IAM permissions for infrastructure discovery.
-   The planned customer AWS connection uses temporary credentials
    obtained through STS role assumption.
-   Keep Terraform validation separate from deployment.
-   Infrastructure-changing actions must require explicit authorization
    and review.
-   Do not include secrets or sensitive account information in LLM
    prompts, application logs, or screenshots.

## Limitations

1.  AWS is the first provider being integrated for infrastructure
    discovery; provider coverage is not equivalent.
2.  Azure and GCP pricing currently uses demonstration estimates rather
    than live pricing integrations.
3.  AWS EC2 Price List API data supports estimates and is not the same
    as actual account billing.
4.  The local AWS `multicloud` CLI profile is used for the current EC2
    discovery workflow; customer cross-account STS role assumption is
    planned.
5.  CloudWatch utilization and Cost Explorer billing integrations are
    planned.
6.  The Digital Twin supports model-based simulation from saved intents;
    it is not synchronized continuously with live cloud resources.
7.  Terraform validation does not deploy infrastructure.
8.  Cost estimates may omit charges unless those cost categories are
    explicitly represented.

## Future Enhancements

1.  **Secure multi-account AWS connectivity:** Implement AWS STS
    `AssumeRole`, verify the assumed identity against the registered
    account, and scope operations to the account owner.
2.  **Expanded AWS discovery:** Add EBS, S3, RDS, load balancers,
    Elastic IPs, and NAT gateways.
3.  **Utilization monitoring:** Retrieve supported CloudWatch metrics
    and identify unavailable metrics clearly.
4.  **Actual billing analysis:** Integrate AWS Cost Explorer where
    enabled and authorized, distinguishing billed costs from estimates.
5.  **Waste detection:** Identify potentially idle, underutilized,
    unattached, or unnecessarily expensive resources using transparent
    rules and available metrics.
6.  **Explainable recommendations:** Include estimated savings,
    assumptions, impact, and human approval before infrastructure
    changes.
7.  **Digital Twin enhancement:** Connect discovered infrastructure
    snapshots to simulation scenarios and compare predicted behaviour
    with observed behaviour.
8.  **Dashboard and reporting:** Add account summaries, filters,
    historical trends, charts, and report exports.
9.  **Broader provider integration:** Improve live Azure and GCP
    discovery and pricing support.
10. **Advanced orchestration:** Develop policy-aware, constraint-based
    infrastructure selection and controlled provisioning workflows.

## Research Direction

The research direction explores the relationship between
natural-language intent, cost-aware resource selection, network
constraints, and multi-cloud orchestration.

Potential research contributions include:

-   Translating natural-language infrastructure intent into structured
    deployment requirements.
-   Comparing resource choices using cost and workload constraints.
-   Including network-related considerations in infrastructure
    selection.
-   Using Digital Twin simulations to evaluate alternative
    infrastructure configurations before deployment.
-   Providing explainable recommendations with assumptions and estimated
    cost impact.

A research evaluation should clearly distinguish implemented
capabilities, simulated results, estimates, and live cloud measurements.
Performance or cost improvements should only be claimed after controlled
experiments against clearly defined baselines.

## Contributing

For development changes:

1.  Create a focused branch for the change.
2.  Keep credentials and environment files out of commits.
3.  Test backend and frontend changes.
4.  Review `git status` and the final diff before committing.
5.  Document whether a change is implemented, experimental, or planned.

## License

No license is specified in the project information currently available.
Add the license selected by the project owners before distributing or
reusing the repository.
