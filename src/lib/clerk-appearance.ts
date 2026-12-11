/**
 * Shared Clerk appearance for the auth screens.
 * Only typography and dimensions are set here — colours stay on Clerk's defaults.
 */
export const authAppearance = {
  elements: {
    rootBox: {
      width: '100%',
      maxWidth: '28rem',
    },
    cardBox: {
      width: '100%',
    },
    card: {
      padding: '2.5rem 2.5rem 2.25rem',
    },
    headerTitle: {
      fontSize: '1.5rem',
      fontWeight: 600,
      lineHeight: 1.2,
      letterSpacing: '-0.03em',
    },
    headerSubtitle: {
      fontSize: '0.9375rem',
      lineHeight: 1.5,
      letterSpacing: '-0.01em',
    },
    formHeaderTitle: {
      fontSize: '1.5rem',
      fontWeight: 600,
      lineHeight: 1.2,
      letterSpacing: '-0.03em',
    },
    formHeaderSubtitle: {
      fontSize: '0.9375rem',
      lineHeight: 1.5,
      letterSpacing: '-0.01em',
    },
    socialButtonsBlockButton: {
      height: '2.75rem',
      fontSize: '0.875rem',
      fontWeight: 500,
      letterSpacing: '-0.01em',
    },
    socialButtonsBlockButtonText: {
      fontSize: '0.875rem',
      fontWeight: 500,
    },
    dividerText: {
      fontSize: '0.75rem',
      fontWeight: 500,
      lineHeight: '1rem',
      letterSpacing: '0.02em',
    },
    formFieldLabel: {
      fontSize: '0.875rem',
      fontWeight: 500,
      lineHeight: '1.25rem',
      letterSpacing: '-0.005em',
    },
    formFieldInput: {
      height: '2.75rem',
      minHeight: '2.75rem',
      fontSize: '1rem',
      lineHeight: '1.5rem',
      paddingInline: '0.875rem',
    },
    formFieldInputGroup: {
      height: '2.75rem',
      minHeight: '2.75rem',
    },
    formButtonPrimary: {
      height: '2.75rem',
      fontSize: '0.9375rem',
      fontWeight: 500,
      letterSpacing: '-0.01em',
    },
    formFieldErrorText: {
      fontSize: '0.8125rem',
      lineHeight: '1.125rem',
    },
    formFieldWarningText: {
      fontSize: '0.8125rem',
      lineHeight: '1.125rem',
    },
    formFieldSuccessText: {
      fontSize: '0.8125rem',
      lineHeight: '1.125rem',
    },
    formFieldInfoText: {
      fontSize: '0.8125rem',
      lineHeight: '1.125rem',
    },
    formFieldHintText: {
      fontSize: '0.8125rem',
      lineHeight: '1.125rem',
    },
    formFieldAction: {
      fontSize: '0.8125rem',
      fontWeight: 500,
    },
    formResendCodeLink: {
      fontSize: '0.8125rem',
      fontWeight: 500,
    },
    otpCodeFieldInput: {
      height: '3rem',
      minHeight: '3rem',
      fontSize: '1.125rem',
      fontWeight: 500,
    },
    identityPreviewText: {
      fontSize: '0.9375rem',
      fontWeight: 500,
    },
    identityPreviewEditButton: {
      fontSize: '0.8125rem',
      fontWeight: 500,
    },
    alternativeMethodsBlockButton: {
      height: '2.75rem',
      minHeight: '2.75rem',
      fontSize: '0.875rem',
      fontWeight: 500,
    },
    footerActionText: {
      fontSize: '0.875rem',
      lineHeight: '1.25rem',
    },
    footerActionLink: {
      fontSize: '0.875rem',
      fontWeight: 500,
    },
  },
} as const
