import { useEffect, type ReactNode } from 'react'
import { I18nextProvider, useTranslation } from 'react-i18next'
import i18n from './i18n'

/** Keeps <html dir/lang> in sync with the active language (RTL ↔ LTR). */
function DirectionSync({ children }: { children: ReactNode }) {
  const { i18n: instance } = useTranslation()

  useEffect(() => {
    const apply = (lng: string) => {
      const dir = lng === 'fa' ? 'rtl' : 'ltr'
      document.documentElement.dir = dir
      document.documentElement.lang = lng
    }
    apply(instance.language)
    instance.on('languageChanged', apply)
    return () => {
      instance.off('languageChanged', apply)
    }
  }, [instance])

  return <>{children}</>
}

export function I18nProvider({ children }: { children: ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <DirectionSync>{children}</DirectionSync>
    </I18nextProvider>
  )
}
