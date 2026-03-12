'use client';

import { useState, useRef } from 'react';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslation } from '@/contexts/language-context';
import {
  Upload,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle,
  ArrowRight,
  Download,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Info,
  FileText,
  Users,
  Building2,
  Briefcase,
} from 'lucide-react';
import toast from 'react-hot-toast';

const IMPORT_TYPES = [
  {
    value: 'contacts',
    label: 'Contacts',
    icon: Users,
    color: 'text-green-600 bg-green-50',
    fields: ['name', 'email', 'phone', 'whatsapp', 'position', 'organization', 'notes'],
    template: 'Name,Email,Phone,WhatsApp,Position,Organization,Notes\nJohn Doe,john@example.com,+1234567890,+1234567890,CEO,Acme Corp,Key decision maker\nJane Smith,jane@example.com,+0987654321,+0987654321,CTO,Tech Inc,Technical contact',
    guide: {
      en: [
        'Name is required — all other fields are optional',
        'Phone and WhatsApp should include country code (e.g., +1234567890)',
        'Organization will be auto-matched to existing organizations by name',
        'Use the Notes field for any additional context about the contact',
      ],
      fr: [
        'Le nom est obligatoire — tous les autres champs sont optionnels',
        'Téléphone et WhatsApp doivent inclure l\'indicatif pays (ex: +1234567890)',
        'L\'organisation sera automatiquement associée aux organisations existantes par nom',
        'Utilisez le champ Notes pour tout contexte supplémentaire',
      ],
      es: [
        'El nombre es obligatorio — todos los demás campos son opcionales',
        'Teléfono y WhatsApp deben incluir código de país (ej: +1234567890)',
        'La organización se vinculará automáticamente a organizaciones existentes por nombre',
        'Use el campo Notas para cualquier contexto adicional',
      ],
    },
  },
  {
    value: 'organizations',
    label: 'Organizations',
    icon: Building2,
    color: 'text-blue-600 bg-blue-50',
    fields: ['companyName', 'industry', 'website', 'location', 'size', 'annualRevenue'],
    template: 'Company Name,Industry,Website,Location,Size,Annual Revenue\nAcme Corp,Technology,https://acme.com,New York,50-200,$5000000\nGlobal Trading,Finance,https://globaltrading.com,London,200-500,$25000000',
    guide: {
      en: [
        'Company Name is required — all other fields are optional',
        'Size can be a range like "1-10", "50-200", or text like "Enterprise"',
        'Annual Revenue should be a number (currency symbols are stripped automatically)',
        'Website should be a full URL (e.g., https://example.com)',
      ],
      fr: [
        'Le nom de l\'entreprise est obligatoire — les autres champs sont optionnels',
        'La taille peut être une plage comme "1-10", "50-200" ou du texte',
        'Le chiffre d\'affaires doit être un nombre (les symboles monétaires sont supprimés)',
        'Le site web doit être une URL complète (ex: https://example.com)',
      ],
      es: [
        'El nombre de la empresa es obligatorio — los demás campos son opcionales',
        'El tamaño puede ser un rango como "1-10", "50-200" o texto',
        'Los ingresos anuales deben ser un número (los símbolos se eliminan automáticamente)',
        'El sitio web debe ser una URL completa (ej: https://example.com)',
      ],
    },
  },
  {
    value: 'deals',
    label: 'Deals',
    icon: Briefcase,
    color: 'text-purple-600 bg-purple-50',
    fields: ['name', 'value', 'probability', 'stage', 'status', 'priority', 'source', 'expectedClose', 'organization', 'contact', 'notes'],
    template: 'Name,Value,Probability,Stage,Status,Priority,Source,Expected Close,Organization,Contact,Notes\nWebsite Redesign,15000,60,Proposal,Open,High,Website,2026-06-30,Acme Corp,John Doe,Follow up next week\nConsulting Deal,8000,30,Qualified,Open,Medium,Referral,2026-08-15,Tech Inc,Jane Smith,Needs demo',
    guide: {
      en: [
        'Name is required — all other fields are optional',
        'Value should be a number (currency symbols are stripped automatically)',
        'Stage must be one of: Lead, Qualified, Demo, Proposal, Closed Won, Closed Lost',
        'Status must be: Open, Won, or Lost',
        'Priority must be: High, Medium, or Low',
        'Expected Close should be in YYYY-MM-DD format',
        'Organization and Contact will be auto-matched to existing records',
      ],
      fr: [
        'Le nom est obligatoire — tous les autres champs sont optionnels',
        'La valeur doit être un nombre (les symboles sont supprimés automatiquement)',
        'L\'étape doit être : Lead, Qualified, Demo, Proposal, Closed Won, Closed Lost',
        'Le statut doit être : Open, Won ou Lost',
        'La priorité doit être : High, Medium ou Low',
        'La date de clôture prévue doit être au format AAAA-MM-JJ',
        'Organisation et Contact seront automatiquement associés aux enregistrements existants',
      ],
      es: [
        'El nombre es obligatorio — todos los demás campos son opcionales',
        'El valor debe ser un número (los símbolos se eliminan automáticamente)',
        'La etapa debe ser: Lead, Qualified, Demo, Proposal, Closed Won, Closed Lost',
        'El estado debe ser: Open, Won o Lost',
        'La prioridad debe ser: High, Medium o Low',
        'La fecha de cierre esperada debe estar en formato AAAA-MM-DD',
        'Organización y Contacto se vincularán automáticamente a registros existentes',
      ],
    },
  },
];

export default function ImportPage() {
  const { t, language } = useTranslation();
  const [step, setStep] = useState(1);
  const [importType, setImportType] = useState('contacts');
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ success: number; errors: number; errorMessages: string[] } | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lang = (language as 'en' | 'fr' | 'es') || 'en';
  const currentType = IMPORT_TYPES.find((t) => t.value === importType)!;

  const downloadTemplate = () => {
    const blob = new Blob([currentType.template], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `revealiq-${importType}-template.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(lang === 'fr' ? 'Modèle téléchargé' : lang === 'es' ? 'Plantilla descargada' : 'Template downloaded');
  };

  const parseCSV = (text: string) => {
    const lines = text.split('\n').filter((line) => line.trim());
    if (lines.length < 2) return { headers: [], data: [] };
    const csvHeaders = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const csvData = lines.slice(1).map((line) => {
      const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
      return csvHeaders.reduce((obj, header, i) => {
        obj[header] = values[i] || '';
        return obj;
      }, {} as Record<string, string>);
    });
    return { headers: csvHeaders, data: csvData };
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;
    if (!uploadedFile.name.endsWith('.csv')) {
      toast.error(lang === 'fr' ? 'Veuillez télécharger un fichier CSV' : lang === 'es' ? 'Por favor suba un archivo CSV' : 'Please upload a CSV file');
      return;
    }
    setFile(uploadedFile);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const { headers: h, data: d } = parseCSV(text);
      setHeaders(h);
      setData(d);
      const autoMapping: Record<string, string> = {};
      currentType.fields.forEach((field) => {
        const match = h.find((header) => header.toLowerCase().replace(/[_\s]/g, '') === field.toLowerCase());
        if (match) autoMapping[field] = match;
      });
      setMapping(autoMapping);
      setStep(2);
    };
    reader.readAsText(uploadedFile);
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: importType, data, mapping }),
      });
      if (res.ok) {
        const r = await res.json();
        setResult(r);
        setStep(3);
        if (r.success > 0) toast.success(`${lang === 'fr' ? 'Importé' : lang === 'es' ? 'Importado' : 'Imported'} ${r.success} ${lang === 'fr' ? 'enregistrements' : lang === 'es' ? 'registros' : 'records'}`);
      } else {
        toast.error(lang === 'fr' ? 'L\'importation a échoué' : lang === 'es' ? 'La importación falló' : 'Import failed');
      }
    } catch {
      toast.error(lang === 'fr' ? 'Quelque chose s\'est mal passé' : lang === 'es' ? 'Algo salió mal' : 'Something went wrong');
    } finally {
      setImporting(false);
    }
  };

  const resetImport = () => {
    setStep(1);
    setFile(null);
    setHeaders([]);
    setData([]);
    setMapping({});
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const stepLabels = {
    en: ['Upload', 'Map Fields', 'Complete'],
    fr: ['Télécharger', 'Mapper', 'Terminé'],
    es: ['Subir', 'Mapear', 'Completado'],
  };

  return (
    <MainLayout title={t('importPage.title')} subtitle={t('importPage.subtitle')}>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-center gap-2 sm:gap-4">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-medium transition-colors ${step >= s ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                {step > s ? <CheckCircle className="w-4 h-4" /> : s}
              </div>
              <span className="ml-1.5 sm:ml-2 text-xs sm:text-sm text-gray-600 hidden sm:inline">
                {stepLabels[lang][s - 1]}
              </span>
              {s < 3 && <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 mx-2 sm:mx-4 text-gray-400" />}
            </div>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {IMPORT_TYPES.map((type) => {
                    const TypeIcon = type.icon;
                    return (
                      <button
                        key={type.value}
                        onClick={() => setImportType(type.value)}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${importType === type.value ? 'border-indigo-500 bg-indigo-50 shadow-sm' : 'border-gray-200 hover:border-gray-300'}`}
                      >
                        <div className={`w-10 h-10 rounded-lg ${type.color} flex items-center justify-center mb-2`}>
                          <TypeIcon className="w-5 h-5" />
                        </div>
                        <p className="font-semibold text-gray-900">{type.label}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{type.fields.length} {lang === 'fr' ? 'champs' : lang === 'es' ? 'campos' : 'fields'}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button onClick={downloadTemplate} variant="outline" className="flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    {lang === 'fr' ? 'Télécharger le Modèle CSV' : lang === 'es' ? 'Descargar Plantilla CSV' : 'Download CSV Template'}
                  </Button>
                  <Button onClick={() => setShowGuide(!showGuide)} variant="ghost" className="flex items-center gap-2 text-gray-600">
                    <HelpCircle className="w-4 h-4" />
                    {lang === 'fr' ? 'Guide Rapide' : lang === 'es' ? 'Guía Rápida' : 'Quick Guide'}
                    {showGuide ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </Button>
                </div>

                {showGuide && (
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-blue-900 mb-2">
                          {lang === 'fr' ? `Guide d'importation — ${currentType.label}` : lang === 'es' ? `Guía de importación — ${currentType.label}` : `Import Guide — ${currentType.label}`}
                        </h4>
                        <ol className="space-y-1.5">
                          {currentType.guide[lang].map((tip, i) => (
                            <li key={i} className="text-sm text-blue-800 flex items-start gap-2">
                              <span className="w-5 h-5 rounded-full bg-blue-200 text-blue-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">{i + 1}</span>
                              {tip}
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className="border-2 border-dashed border-gray-300 rounded-xl p-8 sm:p-12 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-all group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
                  <div className="w-16 h-16 bg-gray-100 group-hover:bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-colors">
                    <Upload className="w-8 h-8 text-gray-400 group-hover:text-indigo-500 transition-colors" />
                  </div>
                  <p className="text-lg font-semibold text-gray-900">
                    {lang === 'fr' ? 'Déposez votre fichier CSV ici' : lang === 'es' ? 'Suelte su archivo CSV aquí' : 'Drop your CSV file here'}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    {lang === 'fr' ? 'ou cliquez pour parcourir' : lang === 'es' ? 'o haga clic para buscar' : 'or click to browse'}
                  </p>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2 text-sm">
                    {lang === 'fr' ? `Colonnes attendues pour ${currentType.label} :` : lang === 'es' ? `Columnas esperadas para ${currentType.label}:` : `Expected columns for ${currentType.label}:`}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {currentType.fields.map((field) => (
                      <span key={field} className="px-2.5 py-1 bg-white rounded-lg text-sm text-gray-600 border border-gray-200 font-mono">
                        {field}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="bg-white rounded-xl p-6 sm:p-8 shadow-sm border border-gray-100">
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {lang === 'fr' ? 'Mapper vos colonnes' : lang === 'es' ? 'Mapear sus columnas' : 'Map Your Columns'}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    <FileSpreadsheet className="w-4 h-4 inline mr-1" />
                    {file?.name} — {data.length} {lang === 'fr' ? 'lignes trouvées' : lang === 'es' ? 'filas encontradas' : 'rows found'}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={resetImport}>
                  {lang === 'fr' ? 'Recommencer' : lang === 'es' ? 'Reiniciar' : 'Start Over'}
                </Button>
              </div>

              <div className="space-y-3">
                {currentType.fields.map((field) => (
                  <div key={field} className="flex items-center gap-3 sm:gap-4">
                    <div className="w-1/3 sm:w-1/4">
                      <span className="text-sm font-medium text-gray-700 font-mono">{field}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <div className="flex-1">
                      <Select value={mapping[field] || '__skip__'} onValueChange={(v) => setMapping({ ...mapping, [field]: v === '__skip__' ? '' : v })}>
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder={lang === 'fr' ? 'Sélectionner' : lang === 'es' ? 'Seleccionar' : 'Select column'} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__skip__">-- {lang === 'fr' ? 'Ignorer' : lang === 'es' ? 'Omitir' : 'Skip'} --</SelectItem>
                          {headers.map((h) => (
                            <SelectItem key={h} value={h}>{h}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2 text-sm">
                  {lang === 'fr' ? 'Aperçu (3 premières lignes)' : lang === 'es' ? 'Vista previa (primeras 3 filas)' : 'Preview (first 3 rows)'}
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>{headers.map((h) => (<th key={h} className="text-left px-2 py-1 text-gray-500 font-medium whitespace-nowrap">{h}</th>))}</tr>
                    </thead>
                    <tbody>
                      {data.slice(0, 3).map((row, i) => (
                        <tr key={i} className="border-t border-gray-200">
                          {headers.map((h) => (<td key={h} className="px-2 py-1.5 text-gray-700 whitespace-nowrap">{row[h]?.substring(0, 30)}</td>))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={resetImport}>
                  {t('common.cancel')}
                </Button>
                <Button onClick={handleImport} disabled={importing} className="bg-indigo-600 hover:bg-indigo-700">
                  {importing
                    ? (lang === 'fr' ? 'Importation...' : lang === 'es' ? 'Importando...' : 'Importing...')
                    : `${lang === 'fr' ? 'Importer' : lang === 'es' ? 'Importar' : 'Import'} ${data.length} ${lang === 'fr' ? 'enregistrements' : lang === 'es' ? 'registros' : 'records'}`}
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && result && (
          <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {lang === 'fr' ? 'Importation Terminée' : lang === 'es' ? 'Importación Completada' : 'Import Complete'}
            </h3>
            <div className="flex justify-center gap-8 my-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-green-600">{result.success}</p>
                <p className="text-sm text-gray-500">{lang === 'fr' ? 'Réussis' : lang === 'es' ? 'Exitosos' : 'Successful'}</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-red-600">{result.errors}</p>
                <p className="text-sm text-gray-500">{lang === 'fr' ? 'Erreurs' : lang === 'es' ? 'Errores' : 'Errors'}</p>
              </div>
            </div>

            {result.errors > 0 && result.errorMessages?.length > 0 && (
              <div className="mt-4 text-left bg-red-50 rounded-lg p-4 max-h-40 overflow-y-auto border border-red-100">
                <div className="flex items-center gap-2 text-red-700 mb-2">
                  <AlertCircle className="w-4 h-4" />
                  <span className="font-medium">{lang === 'fr' ? 'Erreurs :' : lang === 'es' ? 'Errores:' : 'Errors:'}</span>
                </div>
                <ul className="text-sm text-red-600 list-disc list-inside">
                  {result.errorMessages.slice(0, 10).map((msg, i) => (<li key={i}>{msg}</li>))}
                </ul>
              </div>
            )}

            <Button onClick={resetImport} className="mt-6 bg-indigo-600 hover:bg-indigo-700">
              {lang === 'fr' ? 'Importer Plus de Données' : lang === 'es' ? 'Importar Más Datos' : 'Import More Data'}
            </Button>
          </div>
        )}
      </div>
    </MainLayout>
  );
}