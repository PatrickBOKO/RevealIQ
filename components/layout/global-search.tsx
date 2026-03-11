'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Building2, User, Briefcase, X } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface SearchResult {
  deals: Array<{
    id: string;
    name: string;
    value: string;
    stage: string;
    organization?: { companyName: string } | null;
  }>;
  contacts: Array<{
    id: string;
    name: string;
    email?: string | null;
    organization?: { companyName: string } | null;
  }>;
  organizations: Array<{
    id: string;
    companyName: string;
    industry?: string | null;
  }>;
}

interface GlobalSearchProps {
  onClose?: () => void;
}

export default function GlobalSearch({ onClose }: GlobalSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const search = async () => {
      if (query.length < 2) {
        setResults(null);
        return;
      }

      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          credentials: 'include',
        });
        if (res.ok) {
          const data = await res.json();
          setResults(data);
          setIsOpen(true);
        }
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(search, 300);
    return () => clearTimeout(debounce);
  }, [query]);

  const handleSelect = (type: 'deal' | 'contact' | 'organization', id: string) => {
    setIsOpen(false);
    setQuery('');
    onClose?.();
    if (type === 'deal') {
      router.push(`/pipeline?deal=${id}`);
    } else if (type === 'contact') {
      router.push(`/contacts?contact=${id}`);
    } else {
      router.push(`/organizations?org=${id}`);
    }
  };

  const hasResults = results && (
    results.deals.length > 0 ||
    results.contacts.length > 0 ||
    results.organizations.length > 0
  );

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Search deals, contacts, organizations..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results && setIsOpen(true)}
          className="w-full md:w-72 lg:w-80 pl-10 pr-8 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('');
              setResults(null);
              setIsOpen(false);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isOpen && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-xl border border-gray-200 max-h-96 overflow-y-auto z-50">
          {loading ? (
            <div className="p-4 text-center text-gray-500">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600 mx-auto" />
            </div>
          ) : hasResults ? (
            <div className="divide-y divide-gray-100">
              {results?.deals.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">Deals</p>
                  {results.deals.map((deal) => (
                    <button
                      key={deal.id}
                      onClick={() => handleSelect('deal', deal.id)}
                      className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-left"
                    >
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                        <Briefcase className="w-4 h-4 text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{deal.name}</p>
                        <p className="text-xs text-gray-500">
                          {deal.organization?.companyName || 'No organization'} • {formatCurrency(deal.value)}
                        </p>
                      </div>
                      <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                        {deal.stage}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results?.contacts.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">Contacts</p>
                  {results.contacts.map((contact) => (
                    <button
                      key={contact.id}
                      onClick={() => handleSelect('contact', contact.id)}
                      className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-left"
                    >
                      <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                        <User className="w-4 h-4 text-green-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{contact.name}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {contact.email || contact.organization?.companyName || 'No details'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results?.organizations.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">Organizations</p>
                  {results.organizations.map((org) => (
                    <button
                      key={org.id}
                      onClick={() => handleSelect('organization', org.id)}
                      className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 text-left"
                    >
                      <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                        <Building2 className="w-4 h-4 text-purple-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{org.companyName}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {org.industry || 'No industry'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 text-center text-gray-500">
              No results found for "{query}"
            </div>
          )}
        </div>
      )}
    </div>
  );
}
