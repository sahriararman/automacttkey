export class FileHandler {
  async readFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const content = e.target?.result as string;
        
        if (file.name.endsWith('.csv')) {
          // Extract keywords from CSV (assume first column or single column)
          const lines = content.split('\n');
          const keywords = lines
            .map(line => {
              // Handle CSV with commas
              const parts = line.split(',');
              return parts[0].replace(/['"]/g, '').trim();
            })
            .filter(line => line.length > 0)
            .join('\n');
          
          resolve(keywords);
        } else {
          // Treat as plain text
          resolve(content);
        }
      };
      
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  exportToFile(content: string, filename: string) {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  exportToCSV(data: Array<Record<string, any>>, filename: string) {
    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header]?.toString() || '';
          // Escape quotes and wrap in quotes if contains comma
          return value.includes(',') || value.includes('"') 
            ? `"${value.replace(/"/g, '""')}"` 
            : value;
        }).join(',')
      )
    ].join('\n');

    this.exportToFile(csvContent, filename);
  }
}