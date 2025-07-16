# Auth0 Cross Domain SSO Project Guidelines for Junie

This project includes four recipes to create seamless cross-domain single-sign-on (CD-SSO) between custom domains (MCD) of a single Auth0 tenant.

1. OIDC federation and account linking
2. Session transfer
3. Cookie transfer
4. Related Website Sets (RWS)

Each recipe folder includes sequence diagrams and details information to set it up in your own environment and platform.

The sample implementation is for demonstration purposes under safe harbor provisions is for Cloudflare workers.

# Project Structure
Project is five in four top level folder
- `01-oidc-federation/` is design and sample worker implementation for "OIDC federation" solution
- `02-session-transfer/` is design and sample worker implementation for "Session Transfer Token" solution
- `03-cookie-transfer/` is design and sample worker implementation for "Cookie Transfer" solution
- `04-related-website-sets/` is design and sample worker implementation for "Related Website Sets (RWS)" solution
- `terraform/` is terraform scripts to set up samples in an Auth0 tenant

# Cloudflare implementation
Use modern TypeScript for Cloudflare workers ESM implementation. Place main script at `src/index.ts`

## Wrangler 
use `wragler.toml` format for worker configuration. use the following format:

```yaml
name = "jobs-saas"
main = "src/index.ts"
compatibility_date = "2025-07-01"

workers_dev = true

[observability]
enabled = true
head_sampling_rate = 1

[vars]
# variables go in here
```


## tsconfig.json
Use the following compilerOptions in `tsconfig.json` for worker code

```json
{
  "compilerOptions": {
    "target": "esnext",
    "module": "esnext",
    "moduleResolution": "node",
    "esModuleInterop": true,
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "lib": ["esnext"],
    "types": ["@cloudflare/workers-types"]
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
```

## Dependencies in package.json
Add the latest version of `@cloudflare/workers-types` as a devDependency.

## Makefile
Build a Makefile alongside `package.json` and include targets like compile, build and deploy.
Default target should be `compile` that checks if TS code compiles to JS correctly.
`deploy` target uses wrangler

## Linting
Use ESLint + typescript-eslint. Add eslint and typescript-eslint as devDependency. Create `eslint.config.js` in each folder's root. 
Use the following for `eslint.config.js` baseline: 

```javascript
// @ts-check

import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended, 
  prettierConfig 
);
```

## Formatter
Use Prettier. Add prettier and eslint-config-prettier as devDependency.
Add `.prettierrc.json` to code folders with the following baseline structure:

```json
{
  "semi": true,
  "singleQuote": true,
  "bracketSpacing": false,
  "bracketSameLine": true,
  "trailingComma": "all",
  "printWidth": 120
}
```

Add the following targets to `package.json` and Makefile:

```json
{
  "scripts": {
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "format": "prettier --write ."
  }
}
```

# Terraform
Place terraform scripts in `terraform/` folder. The structure of the folder is like this:
- `Makefile` has targets to plan and deploy terraform
- `provider.tf` all the terraform provider definitions go in this file
- `variables.tf` all variable definitions go in this file
- `terraform.auto.tfvars` this file is in `.gitignore` and has all default values

Since we're doing Terraform for Auth0, when bootstrapping terraform, add the latest version of auth0 provider 
and in the variables.tf add the following variables:

* `auth0_domain` is a string plain variable pointing to auth0 tenant
* `auth0_tf_client_id` is a string plain variable pointing to auth0 Terraform client_id  
* `auth0_tf_client_secret` is a sensitive variable pointing to auth0 Terraform client_secret

# Git 
Place `.gitignore` on the root folder. Based on the stack I'm using (Terraform, Cloudflare, TypeScript and IntelliJ) 
populate .gitignore with good defaults. Add `package-lock.json` to `.gitignore`.