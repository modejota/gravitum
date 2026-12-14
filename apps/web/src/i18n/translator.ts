import type { NamespaceKeys, NestedKeyOf, useTranslations } from 'next-intl'

import type { AppMessages } from '#/i18n/messages.ts'

export type Translator<Namespace extends NamespaceKeys<AppMessages, NestedKeyOf<AppMessages>>> = ReturnType<
  typeof useTranslations<Namespace>
>
