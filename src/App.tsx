import React, { useState, useMemo } from 'react';
import { Upload, Download, Filter, Search, Trash2, FileText, Target, AlertCircle, CheckCircle } from 'lucide-react';
import { KeywordProcessor } from './services/KeywordProcessor';
import { FileHandler } from './services/FileHandler';

interface ProcessedKeyword {
  original: string;
  cleaned: string;
  isProduct: boolean;
  score: number;
  reasons: string[];
}

interface FilterStats {
  total: number;
  filtered: number;
  excluded: number;
  duplicatesRemoved: number;
}

function App() {
  const [keywords, setKeywords] = useState<string>('');
  const [processedKeywords, setProcessedKeywords] = useState<ProcessedKeyword[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stats, setStats] = useState<FilterStats | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.8);
  const [minWordCount, setMinWordCount] = useState(2);

  const keywordProcessor = useMemo(() => new KeywordProcessor(), []);
  const fileHandler = useMemo(() => new FileHandler(), []);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const content = await fileHandler.readFile(file);
      setKeywords(content);
    } catch (error) {
      alert('Error reading file. Please make sure it\'s a valid text or CSV file.');
    }
  };

  const processKeywords = async () => {
    if (!keywords.trim()) return;

    setIsProcessing(true);
    
    try {
      const keywordList = keywords
        .split('\n')
        .map(k => k.trim())
        .filter(k => k.length > 0);

      const result = keywordProcessor.processKeywords(keywordList, {
        similarityThreshold,
        minWordCount
      });

      setProcessedKeywords(result.keywords);
      setStats(result.stats);
    } catch (error) {
      console.error('Error processing keywords:', error);
      alert('Error processing keywords. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const exportResults = () => {
    const filteredKeywords = processedKeywords
      .filter(k => k.isProduct)
      .map(k => k.cleaned)
      .join('\n');

    fileHandler.exportToFile(filteredKeywords, 'filtered_amazon_keywords.txt');
  };

  const exportCSV = () => {
    const csvData = processedKeywords
      .filter(k => k.isProduct)
      .map(k => ({
        keyword: k.cleaned,
        score: k.score,
        reasons: k.reasons.join('; ')
      }));

    fileHandler.exportToCSV(csvData, 'filtered_amazon_keywords.csv');
  };

  const clearAll = () => {
    setKeywords('');
    setProcessedKeywords([]);
    setStats(null);
  };

  const filteredResults = processedKeywords.filter(k => k.isProduct);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-600 rounded-xl">
                <Target className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Amazon Keyword Filter</h1>
                <p className="text-sm text-gray-600">Automotive affiliate marketing keyword optimizer</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Advanced Settings
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <Upload className="h-5 w-5 mr-2 text-blue-600" />
                  Input Keywords
                </h2>
                <div className="flex items-center space-x-2">
                  <label className="flex items-center px-3 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 cursor-pointer transition-colors">
                    <FileText className="h-4 w-4 mr-2" />
                    Upload File
                    <input
                      type="file"
                      accept=".txt,.csv"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    onClick={clearAll}
                    className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Clear all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <textarea
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="Enter keywords (one per line) or upload a file..."
                className="w-full h-64 p-4 border border-gray-200 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                style={{ fontFamily: 'ui-monospace, monospace' }}
              />

              {showAdvanced && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-4">
                  <h3 className="font-medium text-gray-900">Advanced Settings</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Similarity Threshold
                      </label>
                      <input
                        type="range"
                        min="0.5"
                        max="0.95"
                        step="0.05"
                        value={similarityThreshold}
                        onChange={(e) => setSimilarityThreshold(Number(e.target.value))}
                        className="w-full"
                      />
                      <span className="text-xs text-gray-500">{similarityThreshold}</span>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Min Word Count
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={minWordCount}
                        onChange={(e) => setMinWordCount(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4 flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  {keywords.split('\n').filter(k => k.trim()).length} keywords entered
                </div>
                <button
                  onClick={processKeywords}
                  disabled={!keywords.trim() || isProcessing}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center"
                >
                  {isProcessing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <Filter className="h-4 w-4 mr-2" />
                      Filter Keywords
                    </>
                  )}
                </button>
              </div>
            </div>

            {stats && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Processing Stats</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
                    <div className="text-sm text-gray-600">Total Input</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{stats.filtered}</div>
                    <div className="text-sm text-gray-600">Product Keywords</div>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-600">{stats.excluded}</div>
                    <div className="text-sm text-gray-600">Excluded</div>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <div className="text-2xl font-bold text-yellow-600">{stats.duplicatesRemoved}</div>
                    <div className="text-sm text-gray-600">Duplicates Removed</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
                  Filtered Results ({filteredResults.length})
                </h2>
                {filteredResults.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={exportResults}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center text-sm"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export TXT
                    </button>
                    <button
                      onClick={exportCSV}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center text-sm"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export CSV
                    </button>
                  </div>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto space-y-2">
                {filteredResults.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No filtered keywords yet</p>
                    <p className="text-sm">Process your keywords to see results here</p>
                  </div>
                ) : (
                  filteredResults.map((keyword, index) => (
                    <div
                      key={index}
                      className="p-3 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-900">{keyword.cleaned}</span>
                        <span className="text-sm text-green-600 font-medium">
                          Score: {keyword.score}
                        </span>
                      </div>
                      {keyword.reasons.length > 0 && (
                        <div className="mt-1 text-xs text-gray-600">
                          Matched: {keyword.reasons.join(', ')}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {processedKeywords.some(k => !k.isProduct) && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center mb-4">
                  <AlertCircle className="h-5 w-5 mr-2 text-red-600" />
                  Excluded Keywords ({processedKeywords.filter(k => !k.isProduct).length})
                </h3>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {processedKeywords
                    .filter(k => !k.isProduct)
                    .slice(0, 20)
                    .map((keyword, index) => (
                      <div
                        key={index}
                        className="p-2 bg-red-50 border border-red-200 rounded text-sm"
                      >
                        <span className="text-gray-700">{keyword.cleaned}</span>
                        {keyword.reasons.length > 0 && (
                          <div className="text-xs text-red-600 mt-1">
                            Excluded: {keyword.reasons.join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  {processedKeywords.filter(k => !k.isProduct).length > 20 && (
                    <div className="text-center text-sm text-gray-500 py-2">
                      ... and {processedKeywords.filter(k => !k.isProduct).length - 20} more
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;