import { RuleConfigSeverity, type UserConfig } from '@commitlint/types'

const AI_ATTRIBUTION = /co-authored-by:|generated with|noreply@anthropic\.com/i

const config: UserConfig = {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'no-ai-attribution': ({ raw }) => [
          !AI_ATTRIBUTION.test(raw ?? ''),
          'commit message must not contain AI attribution (Co-Authored-By, "Generated with", noreply@anthropic.com)',
        ],
      },
    },
  ],
  rules: {
    'body-empty': [RuleConfigSeverity.Error, 'always'],
    'footer-empty': [RuleConfigSeverity.Error, 'always'],
    'header-max-length': [RuleConfigSeverity.Error, 'always', 100],
    'no-ai-attribution': [RuleConfigSeverity.Error, 'always'],
  },
}

export default config
