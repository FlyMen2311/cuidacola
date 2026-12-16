import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

/**
 * The right column of the panel. It takes the keyboard focus because a file that is already decided has
 * nothing to press, and without it the arrow keys could not scroll it.
 */
export function FilePane({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <ScrollView
      role="region"
      aria-label={t('admin.file')}
      tabIndex={0}
      className="flex-1"
      contentContainerClassName="max-w-2xl gap-4 py-6 pr-8 pl-2"
    >
      {children}
    </ScrollView>
  );
}
