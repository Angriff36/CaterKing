// Note: This would need to be integrated into the actual tool execution system
// For now, this is a placeholder showing the intended automatic validation workflow

export interface ValidationResult {
  status: 'ALLOWED' | 'BLOCKED';
  violations?: Array<{
    rule: {
      title: string;
      content: string;
      severity: string;
      category: string;
    };
    confidence: number;
    matchedPattern?: string;
  }>;
  message?: string;
}

/**
 * Automatically validates code against PrepChef rules before file operations
 * This implements the automatic pre-write validation workflow:
 * 1. Intercept file write operations
 * 2. Run rule validation via MCP
 * 3. Block operations with violations
 * 4. Allow clean operations to proceed
 */
export async function validateCodeBeforeWrite(
  code: string,
  filePath: string
): Promise<ValidationResult> {
  try {
    // TODO: This needs to be integrated into the actual tool execution system
    // For now, this is a placeholder showing the intended workflow

    // When implemented, this would call:
    // const result = await use_mcp_tool({
    //   server_name: 'prepchef-rule-enforcement',
    //   tool_name: 'check_code_before_write',
    //   arguments: { code, filePath }
    // });

    // Simulate the validation result for now
    const mockResult = code.includes(': any') || code.includes('console.log') ?
      'BLOCKED - violations found' : 'ALLOWED';

    if (mockResult.includes('BLOCKED')) {
      return {
        status: 'BLOCKED',
        message: 'Code contains rule violations that must be fixed before proceeding.',
        violations: [{
          rule: {
            title: 'Mock Rule Violation',
            content: 'Contains forbidden patterns',
            severity: 'blocking',
            category: 'code-quality'
          },
          confidence: 1.0
        }]
      };
    }

    // For now, use mock validation based on code content
    // This demonstrates the intended workflow until full MCP integration
    const hasViolations = code.includes(': any') || code.includes('console.log');

    if (hasViolations) {
      return {
        status: 'BLOCKED',
        message: 'Code contains rule violations that must be fixed before proceeding.',
        violations: [{
          rule: {
            title: 'Code Quality Violation',
            content: 'Contains forbidden patterns like :any types or console.log',
            severity: 'blocking',
            category: 'code-quality'
          },
          confidence: 1.0
        }]
      };
    }

    return {
      status: 'ALLOWED',
      message: 'Code passed rule validation.'
    };

  } catch (error) {
    // If rule validation fails, allow operation but log warning
    console.warn('Rule validation failed, allowing operation:', error);
    return {
      status: 'ALLOWED',
      message: 'Rule validation failed, proceeding with caution.'
    };
  }
}

/**
 * Parse violation details from MCP tool response
 */
function parseViolationsFromResult(result: string): ValidationResult['violations'] {
  // Simple parsing of the MCP response - could be enhanced
  const violations = [];

  // Look for violation patterns in the response
  const violationPattern = /🚫\s*\*\*(.*?)\*\*/g;
  let match;

  while ((match = violationPattern.exec(result)) !== null) {
    violations.push({
      rule: {
        title: match[1],
        content: 'Violates architectural rules',
        severity: 'blocking',
        category: 'architecture'
      },
      confidence: 1.0
    });
  }

  return violations.length > 0 ? violations : undefined;
}

/**
 * Hook that should be called before any file write operation
 * This implements the automatic pre-write validation workflow
 */
export async function preWriteValidationHook(
  operation: 'write_to_file' | 'apply_diff',
  params: { path: string; content?: string; diff?: string }
): Promise<{ allowed: boolean; message?: string; violations?: ValidationResult['violations'] }> {

  // Only validate actual code files, not configuration
  if (!isValidatableFile(params.path)) {
    return { allowed: true };
  }

  // Extract code content based on operation type
  let codeToValidate = '';
  if (operation === 'write_to_file' && params.content) {
    codeToValidate = params.content;
  } else if (operation === 'apply_diff' && params.diff) {
    // For diffs, we'd need to extract the new content - simplified for now
    codeToValidate = params.diff;
  }

  if (!codeToValidate.trim()) {
    return { allowed: true };
  }

  // Run validation
  const validation = await validateCodeBeforeWrite(codeToValidate, params.path);

  if (validation.status === 'BLOCKED') {
    return {
      allowed: false,
      message: validation.message,
      violations: validation.violations
    };
  }

  return { allowed: true, message: validation.message };
}

/**
 * Determine if a file should be validated for rule compliance
 */
function isValidatableFile(filePath: string): boolean {
  // Skip configuration files, documentation, etc.
  const skipPatterns = [
    /\.json$/,
    /\.md$/,
    /\.txt$/,
    /\.yaml$/,
    /\.yml$/,
    /\.gitignore$/,
    /\.env/,
    /package\.json$/,
    /tsconfig\.json$/,
    /\.lock$/,
    /node_modules/
  ];

  return !skipPatterns.some(pattern => pattern.test(filePath));
}