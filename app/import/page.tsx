'use client';

import { useState, useRef } from 'react';
import MainLayout from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslation } from '@/contexts/language-context';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle, ArrowRight, Download } from 'lucide-react';
import toast from 'react-hot-toast';

const IMPORT_TYPES = [
  { value: 'deals', label: 'Deals', fields: ['name', 'value', 'probability', 'stage', 'status', 'priority', 'source', 'expectedClose', 'organization', 'contact', 'notes'] },
  { value: 'contacts', label: 'Contacts', fields: ['name', 'email', 'phone', 'position', 'organization', 'notes'] },
  { value: 'organizations', label: 'Organizations', fields: ['companyName', 'industry', 'website', 'location', 'size', 'annualRevenue'] },
];

function parseCSV(text: string) {
  const rows: string[][] = [];
  let current = '';
  let inQuotes = false;
  let row: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        row.push(current.trim());
        current = '';
      } else if (char === '\n' || (char === '\r' && next === '\n')) {
        row.push(current.trim());
        if (row.some(cell => cell !== '')) rows.push(row);
        row = [];
        current = '';
        if (char === '\r') i++;
      } else {
        current += char;
      }
    }
  }

  if (current || row.length > 0) {
    row.push(current.trim());
    if (row.some(cell => cell !== '')) rows.push(row);
  }

  if (rows.length < 2) return { headers: [] as string[], data: [] as Record<string, string>[] };

  const headers = rows[0];
  const data = rows.slice(1).map((values) => {
    return headers.reduce((obj, header, i) => {
      obj[header] = values[i] || '';
      return obj;
    }, {} as Record<string, string>);
  });

  return { headers, data };
}

function generateTemplate(importType: string): string {
  const type = IMPORT_TYPES.find((t) => t.value === importType);
  if (!type) return '';
  const header = type.fields.join(',');
  let example = '';
  if (importType === 'deals') {
    example = 'Sample Deal,10000,50,Lead,Open,Medium,Website,2025-06-30,Acme Corp,John Doe,Initial contact made';
  } else if (importType === 'contacts') {
    example = 'Jane Smith,jane@example.com,+1234567890,Sales Manager,Acme Corp,Met at conference';
  } else if (importType === 'organizations') {
    example = 'Acme Corp,Technology,https://acme.com,New York,50-100,5000000';
  }
  return header + '\n' + example + '\n';
}

export default function ImportPage() {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [importType, setImportType] = useState('deals');
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [data, setData] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ success: number; errors: number; errorMessages: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    if (!uploadedFile.name.endsWith('.csv')) {
      toast.error(t('errors.pleaseUploadCSV'));
      return;
    }

    setFile(uploadedFile);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const { headers, data } = parseCSV(text);
      setHeaders(headers);
      setData(data);

      const autoMapping: Record<string, string> = {};
      const typeFields = IMPORT_TYPES.find((t) => t.value === importType)?.fields ?? [];
      typeFields.forEach((field) => {
        const match = headers.find(
          (h) => h.toLowerCase().replace(/[_\s]/g, '') === field.toLowerCase()
        );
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
        const result = await res.json();
        setResult(result);
        setStep(3);
        if (result.success > 0) {
          toast.success(t('importPage.importSuccess'));
        }
      } else {
        toast.error(t('errors.importFailed'));
      }
    } catch (error) {
      toast.error(t('errors.genericError'));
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

  const handleDownloadTemplate = () => {
    const csv = generateTemplate(importType);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${importType}-template.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const typeFields = IMPORT_TYPES.find((t) => t.value === importType)?.fields ?? [];

  return (
    <MainLayout title={t('importPage.title')} subtitle={t('importPage.subtitle')}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Progress */}
        <div className="flex items-center justify-center gap-4">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step >= s ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}
              >
                {s}
              </div>
              <span className="ml-2 text-sm text-gray-600">
                {s === 1 ? t('importPage.stepUpload') : s === 2 ? t('importPage.stepMapFields') : t('importPage.stepComplete')}
              </span>
              {s < 3 && <ArrowRight className="w-4 h-4 mx-4 text-gray-400" />}
            </div>
          ))}
        </div>

        {/* Step 1: Upload */}
        {step === 1 && (
          <div className="bg-white rounded-xl p-8 shadow-sm">
            <div className="space-y-6">
              <div>
                <label className="text-sm font-medium text-gray-700">{t('importPage.importType')}</label>
                <Select value={importType} onValueChange={setImportType}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {IMPORT_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div
                className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center cursor-pointer hover:border-indigo-500 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-900">{t('importPage.dropCSVHere')}</p>
                <p className="text-sm text-gray-500 mt-1">{t('importPage.orClickToBrowse')}</p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{t('importPage.expectedColumns')} {importType}:</h4>
                  <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
                    <Download className="w-4 h-4 mr-2" />
                    {t('importPage.downloadTemplate')}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {typeFields.map((field) => (
                    <span key={field} className="px-2 py-1 bg-white rounded text-sm text-gray-600 border">
                      {field}
                    </span>
                  ))}
                </div>
                {importType === 'deals' && (
                  <div className="mt-3 space-y-1 text-xs text-gray-500">
                    <p>{t('importPage.validStages')}</p>
                    <p>{t('importPage.validStatuses')}</p>
                    <p>{t('importPage.validPriorities')}</p>
                    <p>{t('importPage.dateFormat')}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Map Fields */}
        {step === 2 && (
          <div className="bg-white rounded-xl p-8 shadow-sm">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{t('importPage.mapYourColumns')}</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {file?.name} • {data.length} {t('importPage.rowsFound')}
                  </p>
                </div>
                <Button variant="outline" onClick={resetImport}>
                  {t('importPage.startOver')}
                </Button>
              </div>

              <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-700">
                {t('importPage.mappingGuidance')}
              </div>

              <div className="space-y-4">
                {typeFields.map((field) => (
                  <div key={field} className="flex items-center gap-4">
                    <div className="w-1/3">
                      <span className="text-sm font-medium text-gray-700">{field}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-400" />
                    <div className="flex-1">
                      <Select
                        value={mapping[field] || '__skip__'}
                        onValueChange={(v) => setMapping({ ...mapping, [field]: v === '__skip__' ? '' : v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t('importPage.selectColumn')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__skip__">{t('importPage.skipColumn')}</SelectItem>
                          {headers.map((h) => (
                            <SelectItem key={h} value={h}>
                              {h}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">{t('importPage.previewFirstRows')}</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        {headers.map((h) => (
                          <th key={h} className="text-left px-2 py-1 text-gray-500">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.slice(0, 3).map((row, i) => (
                        <tr key={i} className="border-t">
                          {headers.map((h) => (
                            <td key={h} className="px-2 py-1 text-gray-700">
                              {row[h]?.substring(0, 30)}
                            </td>
                          ))}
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
                <Button onClick={handleImport} disabled={importing}>
                  {importing ? t('importPage.importing') : t('importPage.importRecords').replace('{{count}}', String(data.length))}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Complete */}
        {step === 3 && result && (
          <div className="bg-white rounded-xl p-8 shadow-sm text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('importPage.importComplete')}</h3>
            <div className="flex justify-center gap-8 my-6">
              <div>
                <p className="text-3xl font-bold text-green-600">{result.success}</p>
                <p className="text-sm text-gray-500">{t('importPage.successful')}</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-red-600">{result.errors}</p>
                <p className="text-sm text-gray-500">{t('importPage.errors')}</p>
              </div>
            </div>

            {result.errors > 0 && result.errorMessages?.length > 0 && (
              <div className="mt-4 text-left bg-red-50 rounded-lg p-4 max-h-40 overflow-y-auto">
                <div className="flex items-center gap-2 text-red-700 mb-2">
                  <AlertCircle className="w-4 h-4" />
                  <span className="font-medium">{t('importPage.errors')}:</span>
                </div>
                <ul className="text-sm text-red-600 list-disc list-inside">
                  {result.errorMessages.slice(0, 10).map((msg, i) => (
                    <li key={i}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            <Button onClick={resetImport} className="mt-6">
              {t('importPage.importMoreData')}
            </Button>
          </div>
        )}
      </div>
    </MainLayout>
  );
}