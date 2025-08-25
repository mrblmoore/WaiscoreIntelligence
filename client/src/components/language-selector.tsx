import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage, type LanguageCode } from "@/contexts/language-context";
import { useTranslation } from "@/contexts/translation-context";

export default function LanguageSelector() {
  const { currentLanguage, setLanguage, getLanguage, getAllLanguages } = useLanguage();
  const { t } = useTranslation();
  const languages = getAllLanguages();
  const current = getLanguage(currentLanguage);

  return (
    <div className="flex items-center space-x-2">
      <Globe className="h-4 w-4 text-muted-foreground" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-auto p-2 text-sm">
            <span className="mr-2">{current.flag}</span>
            <span className="hidden sm:inline">{t('auth.selectLanguage')}</span>
            <span className="sm:hidden">{current.name}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {Object.entries(languages).map(([code, language]) => (
            <DropdownMenuItem
              key={code}
              onClick={() => setLanguage(code as LanguageCode)}
              className={`flex items-center space-x-3 cursor-pointer ${
                currentLanguage === code ? "bg-accent" : ""
              }`}
            >
              <span className="text-lg">{language.flag}</span>
              <span className="flex-1">{language.name}</span>
              {currentLanguage === code && (
                <span className="text-xs text-muted-foreground">✓</span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}