# zero-factory

Budget app built on AWS Amplify Gen 3 with Angular.

## Project structure

- Angular application files are located at the repository root
- `amplify.jsonc`: Amplify build and deployment configuration
- `src/app/models/`: TypeScript models for categories and transactions
- `src/app/services/`: local CRUD services using browser storage

Install dependencies from the repository root:

```bash
npm install
```

## Features

- Create, view, rename, and delete budget categories
- Navigate between dedicated Configuration and Transactions pages
- Prevent duplicate category names using a trimmed, case-insensitive comparison
- Prevent deleting a category that is referenced by a transaction
- Create, view, edit, and delete transactions assigned to categories
- Assign and persist a distinct category allocation for each selected month,
  with a `0` fallback when no allocation exists
- Reallocate monthly allocations between categories or to/from the
  unallocated amount
- Define optional per-category monthly budget targets and apply them to
  future months without overwriting manual allocations
- Display each transaction's category name with an explicit fallback for
  orphaned category references
- Calculate each category balance from its allocated amount, inflows, and
  outflows
- View monthly allocation, inflows, outflows, and net balance for every
  category from the Overview page
- Switch between light and dark themes from the common navigation; the
  preference is persisted locally and defaults to the system preference
- Persist categories and transactions in browser `localStorage`; the in-memory
  cache remains available if browser storage cannot be accessed

## AWS CLI and Amplify setup

### GitHub Codespaces

Codespaces does not necessarily include AWS CLI or Amplify Gen 3 support. In
this repository, AWS CLI v2 can be installed or updated from the official AWS
installer. From the repository root:

```bash
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip -q awscliv2.zip
sudo ./aws/install --update
rm awscliv2.zip
aws --version
```

The commands download AWS CLI v2, extract it, and update an existing system
installation. In Codespaces, `sudo` is generally available without a password.
If AWS CLI is not installed yet, omit `--update`:

```bash
sudo ./aws/install
```

The AWS CLI v2 bundle must include Amplify Gen 3 commands. Verify them with:

```bash
aws amplifygen3 help
```

If AWS CLI is already installed, no repository-local installation is needed.
You can instead install or update AWS CLI using the official AWS instructions.

### Configure AWS credentials

Run:

```bash
aws configure
```

Enter an AWS access key ID, secret access key, and preferred region. For
temporary credentials, also provide the session token with:

```bash
aws configure set aws_session_token <session-token>
```

In Codespaces, avoid storing long-lived credentials in repository files or
committing them. Prefer temporary credentials supplied by your development
environment or AWS IAM Identity Center:

```bash
aws configure sso
aws sso login
```

Confirm the current identity and permissions:

```bash
aws sts get-caller-identity
```

Your AWS principal needs permission to manage Amplify Gen 3 applications,
deployments, environments, IAM roles, and related resources.

## Amplify Gen 3 deployment

The app configuration is in `amplify.jsonc`. To create the cloud app from the
repository root:

```bash
aws amplifygen3 create
```

This command may prompt for application details and create cloud resources.
Review its output before continuing.

Deploy the current project:

```bash
aws amplifygen3 deploy
```

To deploy a named environment:

```bash
aws amplifygen3 deploy --env production
```

The Amplify build uses the repository root and publishes
`dist/zero-factory/browser`.

## Run locally

Start the Angular development server directly:

```bash
npm start
```

To run the Angular app together with the local Amplify backend:

```bash
aws amplifygen3 local run
```

Amplify supplies the `PORT` environment variable to the `dev` npm script, and
the Angular development server listens on that port.

## Build

```bash
npm run build
```
