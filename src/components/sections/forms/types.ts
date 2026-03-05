export interface Form {
  id: string
  name: string
  description: string | null
  slug: string
  isActive: boolean
  isPublic: boolean
  stageId: string | null
  stage?: {
    id: string
    name: string
    color: string
  }
  listId?: string | null
  list?: {
    id: string
    name: string
    color: string
  }
  defaultOwnerId: string | null
  defaultTeamId: string | null
  defaultOwner?: {
    id: string
    name: string
  }
  defaultTeam?: {
    id: string
    name: string
  }
  submitButtonText: string
  successMessage: string | null
  successRedirectUrl: string | null
  primaryColor: string
  backgroundColor: string
  logoUrl: string | null
  landingPageEnabled: boolean
  landingPageTitle: string | null
  landingPageSubtitle: string | null
  landingPageContent: string | null
  embedEnabled: boolean
  embedAllowedDomains: string[]
  trackingEnabled: boolean
  facebookPixelId: string | null
  googleAnalyticsId: string | null
  googleTagManagerId: string | null
  customTrackingCode: string | null
  createdAt: string
  updatedAt: string
  viewCount: number
  submissionCount: number
  fields: FormField[]
}

export interface FormField {
  id: string
  formId: string
  key: string
  label: string
  type: FormFieldType
  placeholder: string | null
  helpText: string | null
  defaultValue: string | null
  isRequired: boolean
  options: any | null
  minLength: number | null
  maxLength: number | null
  minValue: number | null
  maxValue: number | null
  pattern: string | null
  order: number
  width: number
  isHidden: boolean
  conditions: any | null
  createdAt: string
  updatedAt: string
}

export interface FormFieldOption {
  label: string
  value: any
}

export type FormFieldType =
  | 'TEXT'
  | 'EMAIL'
  | 'PHONE'
  | 'NUMBER'
  | 'CURRENCY'
  | 'SELECT'
  | 'MULTI_SELECT'
  | 'CHECKBOX'
  | 'RADIO'
  | 'DATE'
  | 'DATETIME'
  | 'TEXTAREA'
  | 'FILE'
  | 'URL'
  | 'RATING'
  | 'HIDDEN';
