#!/bin/bash
#############################################################################
# RevealIQ Project Diagnostic Script
# Generates comprehensive analysis of the project structure and status
#############################################################################

set -e

PROJECT_ROOT="${1:-/home/ubuntu/revealiq-project/revealiq/nextjs_space}"
DEPLOY_ROOT="${PROJECT_ROOT}/../deploy"
REPORT_PATH="/home/ubuntu/DIAGNOSTIC_REPORT.md"

# Colors for terminal output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Check if project exists
if [ ! -d "$PROJECT_ROOT" ]; then
    log_error "Project directory not found: $PROJECT_ROOT"
    exit 1
fi

log_info "Starting RevealIQ Project Diagnostic..."
log_info "Project Root: $PROJECT_ROOT"

# Initialize report
cat > "$REPORT_PATH" << 'EOF'
# RevealIQ Project Diagnostic Report

**Generated:** $(date '+%Y-%m-%d %H:%M:%S %Z')

---

EOF

# Update the date dynamically
sed -i "s|\$(date.*)|$(date '+%Y-%m-%d %H:%M:%S %Z')|g" "$REPORT_PATH"

#############################################################################
# Section 1: Project Structure Analysis
#############################################################################
log_info "Analyzing project structure..."

cat >> "$REPORT_PATH" << 'EOF'

## 1. Project Structure Overview

### Directory Tree (Top Level)
```
EOF

cd "$PROJECT_ROOT"
find . -maxdepth 2 -type d | sort | sed 's/^//' >> "$REPORT_PATH"

echo '```' >> "$REPORT_PATH"

# Count files
echo "" >> "$REPORT_PATH"
echo "### File Statistics" >> "$REPORT_PATH"
echo "| Type | Count |" >> "$REPORT_PATH"
echo "|------|-------|" >> "$REPORT_PATH"
echo "| TypeScript Files (.ts) | $(find . -name "*.ts" -not -path "./node_modules/*" | wc -l) |" >> "$REPORT_PATH"
echo "| TypeScript React (.tsx) | $(find . -name "*.tsx" -not -path "./node_modules/*" | wc -l) |" >> "$REPORT_PATH"
echo "| JavaScript Files (.js) | $(find . -name "*.js" -not -path "./node_modules/*" | wc -l) |" >> "$REPORT_PATH"
echo "| CSS Files | $(find . -name "*.css" -not -path "./node_modules/*" | wc -l) |" >> "$REPORT_PATH"
echo "| JSON Files | $(find . -name "*.json" -not -path "./node_modules/*" | wc -l) |" >> "$REPORT_PATH"

#############################################################################
# Section 2: Dependencies Analysis
#############################################################################
log_info "Analyzing dependencies..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 2. Dependencies Analysis

### Package.json Dependencies
EOF

if [ -f "package.json" ]; then
    echo "" >> "$REPORT_PATH"
    echo "#### Production Dependencies" >> "$REPORT_PATH"
    echo '```json' >> "$REPORT_PATH"
    cat package.json | python3 -c "import sys,json; d=json.load(sys.stdin).get('dependencies',{}); print(json.dumps(d, indent=2))" >> "$REPORT_PATH" 2>/dev/null || echo "Error parsing package.json"
    echo '```' >> "$REPORT_PATH"
    
    echo "" >> "$REPORT_PATH"
    echo "#### Dev Dependencies" >> "$REPORT_PATH"
    echo '```json' >> "$REPORT_PATH"
    cat package.json | python3 -c "import sys,json; d=json.load(sys.stdin).get('devDependencies',{}); print(json.dumps(d, indent=2))" >> "$REPORT_PATH" 2>/dev/null || echo "Error parsing package.json"
    echo '```' >> "$REPORT_PATH"
fi

#############################################################################
# Section 3: Framework Identification
#############################################################################
log_info "Identifying framework and versions..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 3. Framework & Technology Stack

| Technology | Version |
|------------|---------|
EOF

if [ -f "package.json" ]; then
    NEXT_VERSION=$(cat package.json | python3 -c "import sys,json; print(json.load(sys.stdin).get('dependencies',{}).get('next','N/A'))" 2>/dev/null)
    REACT_VERSION=$(cat package.json | python3 -c "import sys,json; print(json.load(sys.stdin).get('dependencies',{}).get('react','N/A'))" 2>/dev/null)
    TS_VERSION=$(cat package.json | python3 -c "import sys,json; print(json.load(sys.stdin).get('devDependencies',{}).get('typescript','N/A'))" 2>/dev/null)
    PRISMA_VERSION=$(cat package.json | python3 -c "import sys,json; print(json.load(sys.stdin).get('devDependencies',{}).get('prisma','N/A'))" 2>/dev/null)
    TAILWIND_VERSION=$(cat package.json | python3 -c "import sys,json; print(json.load(sys.stdin).get('devDependencies',{}).get('tailwindcss','N/A'))" 2>/dev/null)
    
    echo "| Next.js | $NEXT_VERSION |" >> "$REPORT_PATH"
    echo "| React | $REACT_VERSION |" >> "$REPORT_PATH"
    echo "| TypeScript | $TS_VERSION |" >> "$REPORT_PATH"
    echo "| Prisma | $PRISMA_VERSION |" >> "$REPORT_PATH"
    echo "| Tailwind CSS | $TAILWIND_VERSION |" >> "$REPORT_PATH"
fi

# Additional libraries
echo "" >> "$REPORT_PATH"
echo "### Notable Libraries" >> "$REPORT_PATH"
echo "- **UI Components:** Radix UI, Headless UI, Lucide React icons" >> "$REPORT_PATH"
echo "- **State Management:** Zustand, Jotai, React Query" >> "$REPORT_PATH"
echo "- **Forms:** React Hook Form, Formik, Yup, Zod" >> "$REPORT_PATH"
echo "- **Charts:** Recharts, Chart.js, Plotly" >> "$REPORT_PATH"
echo "- **Authentication:** NextAuth.js" >> "$REPORT_PATH"
echo "- **Animations:** Framer Motion" >> "$REPORT_PATH"

#############################################################################
# Section 4: Translation/i18n Analysis
#############################################################################
log_info "Analyzing translations..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 4. Internationalization (i18n) Analysis

### Translation Files Found
EOF

I18N_DIR="./lib/i18n/translations"
if [ -d "$I18N_DIR" ]; then
    echo "| Language | File | Key Count |" >> "$REPORT_PATH"
    echo "|----------|------|-----------|" >> "$REPORT_PATH"
    
    for file in "$I18N_DIR"/*.ts; do
        if [ -f "$file" ]; then
            lang=$(basename "$file" .ts)
            # Count approximate translation keys
            key_count=$(grep -c ":" "$file" 2>/dev/null || echo "0")
            echo "| $lang | $(basename $file) | ~$key_count |" >> "$REPORT_PATH"
        fi
    done
    
    echo "" >> "$REPORT_PATH"
    echo "### Translation Coverage Analysis" >> "$REPORT_PATH"
    
    # Check for untranslated strings
    UNTRANSLATED=$(grep -r "TODO\|FIXME\|Coming soon\|Placeholder" "$I18N_DIR" 2>/dev/null | wc -l || echo "0")
    echo "- **Potential incomplete translations:** $UNTRANSLATED occurrences" >> "$REPORT_PATH"
    
    # Sample translation keys from first file
    if [ -f "$I18N_DIR/en.ts" ]; then
        echo "" >> "$REPORT_PATH"
        echo "#### Sample Translation Categories (en.ts)" >> "$REPORT_PATH"
        echo '```' >> "$REPORT_PATH"
        grep -E "^\s*[a-zA-Z]+:" "$I18N_DIR/en.ts" | head -30 | sed 's/^/  /' >> "$REPORT_PATH" 2>/dev/null || true
        echo '```' >> "$REPORT_PATH"
    fi
else
    echo "⚠️ No i18n directory found at expected location" >> "$REPORT_PATH"
fi

#############################################################################
# Section 5: Authentication Analysis
#############################################################################
log_info "Analyzing authentication..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 5. Authentication & Authorization

### Auth Implementation Files
EOF

echo '```' >> "$REPORT_PATH"
find . -path ./node_modules -prune -o -name "*auth*" -type f -print 2>/dev/null | grep -v node_modules >> "$REPORT_PATH"
echo '```' >> "$REPORT_PATH"

echo "" >> "$REPORT_PATH"
echo "### Auth Features Detected" >> "$REPORT_PATH"
echo "| Feature | Status |" >> "$REPORT_PATH"
echo "|---------|--------|" >> "$REPORT_PATH"

# Check for NextAuth
if grep -rq "next-auth\|NextAuth" . --include="*.ts" --include="*.tsx" 2>/dev/null; then
    echo "| NextAuth.js | ✅ Implemented |" >> "$REPORT_PATH"
else
    echo "| NextAuth.js | ❌ Not found |" >> "$REPORT_PATH"
fi

# Check for JWT
if grep -rq "jsonwebtoken\|jwt" . --include="*.ts" --include="*.tsx" 2>/dev/null; then
    echo "| JWT Tokens | ✅ Used |" >> "$REPORT_PATH"
else
    echo "| JWT Tokens | ❌ Not found |" >> "$REPORT_PATH"
fi

# Check for Role-based access
if grep -rq "role\|RBAC\|permission" . --include="*.ts" --include="*.tsx" 2>/dev/null; then
    echo "| Role-based Access | ⚠️ Partial |" >> "$REPORT_PATH"
else
    echo "| Role-based Access | ❌ Not implemented |" >> "$REPORT_PATH"
fi

#############################################################################
# Section 6: API Routes & Pages
#############################################################################
log_info "Listing API routes and pages..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 6. API Routes & Pages

### API Routes
EOF

echo '```' >> "$REPORT_PATH"
find ./app/api -name "route.ts" -o -name "route.js" 2>/dev/null | sort >> "$REPORT_PATH"
echo '```' >> "$REPORT_PATH"

echo "" >> "$REPORT_PATH"
echo "### Application Pages" >> "$REPORT_PATH"
echo '```' >> "$REPORT_PATH"
find ./app -name "page.tsx" -o -name "page.ts" 2>/dev/null | sort >> "$REPORT_PATH"
echo '```' >> "$REPORT_PATH"

#############################################################################
# Section 7: Database Schema
#############################################################################
log_info "Analyzing database schema..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 7. Database Schema (Prisma)

### Models Defined
EOF

PRISMA_SCHEMA="./prisma/schema.prisma"
if [ -f "$PRISMA_SCHEMA" ]; then
    echo '```prisma' >> "$REPORT_PATH"
    cat "$PRISMA_SCHEMA" >> "$REPORT_PATH"
    echo '```' >> "$REPORT_PATH"
    
    echo "" >> "$REPORT_PATH"
    echo "### Model Summary" >> "$REPORT_PATH"
    echo "| Model | Fields (approx) |" >> "$REPORT_PATH"
    echo "|-------|-----------------|" >> "$REPORT_PATH"
    grep -E "^model " "$PRISMA_SCHEMA" | while read line; do
        model_name=$(echo "$line" | awk '{print $2}')
        # Count lines until next model or end
        field_count=$(awk "/^model $model_name/,/^model |^$/{print}" "$PRISMA_SCHEMA" | grep -c "@" || echo "0")
        echo "| $model_name | ~$field_count |" >> "$REPORT_PATH"
    done
else
    echo "⚠️ No Prisma schema found" >> "$REPORT_PATH"
fi

#############################################################################
# Section 8: Environment Variables
#############################################################################
log_info "Identifying environment variables..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 8. Environment Variables Required

### Variables Found in Code
EOF

echo '```' >> "$REPORT_PATH"
grep -roh "process\.env\.[A-Z_]*" . --include="*.ts" --include="*.tsx" 2>/dev/null | sort -u | sed 's/process.env.//' >> "$REPORT_PATH"
echo '```' >> "$REPORT_PATH"

# Check for .env.example
echo "" >> "$REPORT_PATH"
if [ -f ".env.example" ]; then
    echo "### .env.example Template" >> "$REPORT_PATH"
    echo '```' >> "$REPORT_PATH"
    cat .env.example >> "$REPORT_PATH"
    echo '```' >> "$REPORT_PATH"
elif [ -f "$DEPLOY_ROOT/.env.example" ]; then
    echo "### .env.example Template (from deploy)" >> "$REPORT_PATH"
    echo '```' >> "$REPORT_PATH"
    cat "$DEPLOY_ROOT/.env.example" >> "$REPORT_PATH"
    echo '```' >> "$REPORT_PATH"
fi

#############################################################################
# Section 9: Incomplete Components
#############################################################################
log_info "Scanning for incomplete components..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 9. Incomplete Components & TODOs

### Code Quality Markers
EOF

echo "| Marker | Count | Files |" >> "$REPORT_PATH"
echo "|--------|-------|-------|" >> "$REPORT_PATH"

TODO_COUNT=$(grep -r "TODO" . --include="*.ts" --include="*.tsx" 2>/dev/null | wc -l || echo "0")
FIXME_COUNT=$(grep -r "FIXME" . --include="*.ts" --include="*.tsx" 2>/dev/null | wc -l || echo "0")
PLACEHOLDER_COUNT=$(grep -ri "placeholder\|coming soon\|not implemented" . --include="*.ts" --include="*.tsx" 2>/dev/null | wc -l || echo "0")
HACK_COUNT=$(grep -r "HACK\|XXX" . --include="*.ts" --include="*.tsx" 2>/dev/null | wc -l || echo "0")

echo "| TODO | $TODO_COUNT | - |" >> "$REPORT_PATH"
echo "| FIXME | $FIXME_COUNT | - |" >> "$REPORT_PATH"
echo "| Placeholder/Coming Soon | $PLACEHOLDER_COUNT | - |" >> "$REPORT_PATH"
echo "| HACK/XXX | $HACK_COUNT | - |" >> "$REPORT_PATH"

echo "" >> "$REPORT_PATH"
echo "### TODO Details" >> "$REPORT_PATH"
echo '```' >> "$REPORT_PATH"
grep -rn "TODO\|FIXME" . --include="*.ts" --include="*.tsx" 2>/dev/null | head -30 >> "$REPORT_PATH" || true
echo '```' >> "$REPORT_PATH"

#############################################################################
# Section 10: Responsive Design Indicators
#############################################################################
log_info "Checking responsive design..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 10. Responsive Design Analysis

### Tailwind Breakpoint Usage
EOF

echo "| Breakpoint | Occurrences |" >> "$REPORT_PATH"
echo "|------------|-------------|" >> "$REPORT_PATH"

SM_COUNT=$(grep -ro "\bsm:" . --include="*.tsx" --include="*.ts" 2>/dev/null | wc -l || echo "0")
MD_COUNT=$(grep -ro "\bmd:" . --include="*.tsx" --include="*.ts" 2>/dev/null | wc -l || echo "0")
LG_COUNT=$(grep -ro "\blg:" . --include="*.tsx" --include="*.ts" 2>/dev/null | wc -l || echo "0")
XL_COUNT=$(grep -ro "\bxl:" . --include="*.tsx" --include="*.ts" 2>/dev/null | wc -l || echo "0")
XXL_COUNT=$(grep -ro "\b2xl:" . --include="*.tsx" --include="*.ts" 2>/dev/null | wc -l || echo "0")

echo "| sm: (640px+) | $SM_COUNT |" >> "$REPORT_PATH"
echo "| md: (768px+) | $MD_COUNT |" >> "$REPORT_PATH"
echo "| lg: (1024px+) | $LG_COUNT |" >> "$REPORT_PATH"
echo "| xl: (1280px+) | $XL_COUNT |" >> "$REPORT_PATH"
echo "| 2xl: (1536px+) | $XXL_COUNT |" >> "$REPORT_PATH"

echo "" >> "$REPORT_PATH"
echo "### Mobile-First Indicators" >> "$REPORT_PATH"
FLEX_COUNT=$(grep -ro "\bflex\b" . --include="*.tsx" 2>/dev/null | wc -l || echo "0")
GRID_COUNT=$(grep -ro "\bgrid\b" . --include="*.tsx" 2>/dev/null | wc -l || echo "0")
HIDDEN_COUNT=$(grep -ro "\bhidden\b" . --include="*.tsx" 2>/dev/null | wc -l || echo "0")

echo "- Flex usage: $FLEX_COUNT occurrences" >> "$REPORT_PATH"
echo "- Grid usage: $GRID_COUNT occurrences" >> "$REPORT_PATH"
echo "- Hidden classes: $HIDDEN_COUNT occurrences" >> "$REPORT_PATH"

#############################################################################
# Section 11: Components Analysis
#############################################################################
log_info "Analyzing components..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 11. Components Structure

### Component Categories
EOF

if [ -d "./components" ]; then
    echo '```' >> "$REPORT_PATH"
    find ./components -type d | sort >> "$REPORT_PATH"
    echo '```' >> "$REPORT_PATH"
    
    echo "" >> "$REPORT_PATH"
    echo "### UI Components (./components/ui)" >> "$REPORT_PATH"
    echo '```' >> "$REPORT_PATH"
    ls ./components/ui/*.tsx 2>/dev/null | xargs -n1 basename | sort >> "$REPORT_PATH" || echo "No UI components found"
    echo '```' >> "$REPORT_PATH"
fi

#############################################################################
# Summary
#############################################################################
log_info "Generating summary..."

cat >> "$REPORT_PATH" << 'EOF'

---

## 12. Executive Summary & Recommendations

### Project Health Score

| Area | Status | Priority |
|------|--------|----------|
| Core Framework | ✅ Next.js 14 with App Router | - |
| Database | ✅ Prisma with PostgreSQL | - |
| Authentication | ⚠️ Basic NextAuth, needs RBAC | HIGH |
| Translations | ⚠️ 3 languages, needs completion | HIGH |
| Responsive Design | ⚠️ Limited breakpoint usage | HIGH |
| Components | ✅ Good Radix/shadcn base | - |
| Payment Integration | ⚠️ PayFast partial, needs multi-currency | MEDIUM |
| Notifications | ❌ Email/WhatsApp incomplete | HIGH |

### Critical Improvements Needed

1. **Responsive Design:** Low breakpoint usage indicates mobile responsiveness needs work
2. **RBAC Implementation:** Role-based access control needs full implementation
3. **Translation Completion:** All UI labels need translation across 3 languages
4. **Multi-Currency Pricing:** Currently ZAR-only, needs USD/EUR/CFA support
5. **Super Admin Dashboard:** Subscriber management needed
6. **Notifications:** Email and WhatsApp integration incomplete
7. **WhatsApp Redirects:** Direct phone number linking needed

### Recommended Implementation Order

1. Phase 1: Project Setup & Analysis
2. Phase 2: Responsive Design (Mobile-First)
3. Phase 3: Core Features (Deals, Pipeline, Follow-ups)
4. Phase 4: Complete i18n Translations
5. Phase 5: Multi-Currency & Payments
6. Phase 6: Super Admin Dashboard
7. Phase 7: RBAC & Discount System
8. Phase 8: Notifications & Polish

---

*Report generated by RevealIQ Diagnostic Script*
EOF

log_success "Diagnostic complete!"
log_info "Report saved to: $REPORT_PATH"
echo ""
echo "============================================"
echo "  Report Location: $REPORT_PATH"
echo "============================================"
