import type { FieldErrors } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Rise } from '../motion';
import { Text } from './text';

/**
 * Goes next to the button of a long form: what is wrong may be out of sight, and without this the button
 * would seem to do nothing.
 */
export function FormErrors({
  errors = {},
  failure,
}: {
  errors?: FieldErrors;
  /** What stopped it once sent: no connection, for one. */
  failure?: string | null;
}) {
  const { t } = useTranslation();
  const says = Object.keys(errors).length > 0 ? 'common.checkForm' : failure && `errors.${failure}`;
  if (!says) return null;
  return (
    <Rise>
      <Text accessibilityRole="alert" className="font-semibold text-danger text-sm">
        {t(says)}
      </Text>
    </Rise>
  );
}
