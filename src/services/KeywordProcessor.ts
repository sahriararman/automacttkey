export interface ProcessingOptions {
  similarityThreshold: number;
  minWordCount: number;
}

export interface ProcessedKeyword {
  original: string;
  cleaned: string;
  isProduct: boolean;
  score: number;
  reasons: string[];
}

export interface ProcessingResult {
  keywords: ProcessedKeyword[];
  stats: {
    total: number;
    filtered: number;
    excluded: number;
    duplicatesRemoved: number;
  };
}

export class KeywordProcessor {
  private excludePatterns = [
    // Location-based queries
    /\b(near me|nearby|close by|around me|in my area)\b/i,
    
    // Service providers and locations
    /\b(mechanic|garage|shop|repair shop|auto shop|service center|dealer|dealership)\b/i,
    /\b(store|location|address|hours|open|closed|appointment)\b/i,
    
    // Services (not products)
    /\b(installation|install|fitting|mount|repair service|fix|fixing)\b/i,
    /\b(diagnostic|inspection|tune up|oil change|maintenance|servicing)\b/i,
    /\b(alignment|balancing|rotation|flush|bleeding)\b/i,
    
    // DIY/Tutorial content
    /\b(how to|tutorial|diy|step by step|instructions|guide|manual)\b/i,
    /\b(replace|replacement guide|install guide|repair guide)\b/i,
    
    // Non-commercial/informational
    /\b(what is|why|when|where|definition|meaning|explained)\b/i,
    /\b(symptoms|signs|causes|problems|troubleshooting|diagnosis)\b/i,
    
    // Free/non-purchase content
    /\b(free|download|manual|pdf|torrent|crack|pirate)\b/i,
    
    // Non-product services
    /\b(rental|rent|lease|financing|loan|insurance|warranty claim)\b/i,
    /\b(junkyard|scrap|salvage|wrecking|recycling|used parts)\b/i,
    /\b(job|career|hiring|employment|work|training|school)\b/i,
    /\b(accident|crash|injury|lawyer|attorney|legal|claim)\b/i,
    
    // Avoid question-based keywords
    /^(why|what|when|where|which|who|how)\b/i,
    
    // Software/digital products not on Amazon
    /\b(software|app|download|program|code|hack|mod)\b/i
  ];

  private productIndicators = [
    'best', 'top', 'review', 'reviews', 'buy', 'purchase', 'price', 'cost',
    'cheap', 'affordable', 'deal', 'sale', 'discount', 'comparison', 'vs',
    'brand', 'model', 'quality', 'durable', 'warranty', 'amazon', 'online',
    'oem', 'aftermarket', 'genuine', 'replacement', 'upgrade', 'performance',
    'heavy duty', 'premium', 'universal', 'compatible', 'fit', 'for',
    'high quality', 'rated', 'recommended', 'popular', 'seller'
  ];

  private productCategories = [
    // Engine Parts
    'engine', 'motor', 'piston', 'cylinder', 'gasket', 'seal', 'belt', 'hose',
    'spark plug', 'ignition', 'coil', 'distributor', 'carburetor', 'injector',
    'turbo', 'supercharger', 'manifold', 'exhaust', 'muffler', 'catalytic converter',
    'radiator', 'thermostat', 'water pump', 'oil pump', 'fuel pump', 'air filter',
    'oil filter', 'fuel filter', 'pcv valve', 'throttle body', 'mass airflow',
    
    // Transmission & Drivetrain
    'transmission', 'clutch', 'flywheel', 'differential', 'axle', 'cv joint',
    'driveshaft', 'u joint', 'transfer case', 'torque converter', 'shift kit',
    
    // Suspension & Steering
    'shock', 'strut', 'spring', 'coilover', 'sway bar', 'control arm', 'ball joint',
    'tie rod', 'steering rack', 'power steering', 'steering wheel', 'bushings',
    'suspension kit', 'lowering spring', 'lift kit', 'stabilizer',
    
    // Brakes
    'brake pad', 'brake disc', 'rotor', 'caliper', 'brake line', 'brake fluid',
    'master cylinder', 'brake booster', 'abs', 'brake kit', 'performance brake',
    
    // Wheels & Tires
    'wheel', 'rim', 'tire', 'tyre', 'alloy wheel', 'steel wheel', 'hubcap',
    'wheel bearing', 'tire pressure', 'tpms', 'lug nut', 'wheel spacer',
    'racing wheel', 'winter tire', 'all season', 'performance tire',
    
    // Electrical
    'battery', 'alternator', 'starter', 'fuse', 'relay', 'wiring', 'harness',
    'headlight', 'taillight', 'led', 'hid', 'bulb', 'fog light', 'turn signal',
    'horn', 'switch', 'sensor', 'ecu', 'module', 'diagnostic',
    
    // Interior & Exterior
    'seat cover', 'floor mat', 'steering wheel cover', 'dash cam', 'mirror',
    'window tint', 'spoiler', 'bumper', 'grille', 'body kit', 'fender',
    'hood', 'door handle', 'weatherstrip', 'trim', 'emblem', 'decal',
    
    // Maintenance & Tools
    'oil', 'coolant', 'antifreeze', 'brake fluid', 'transmission fluid',
    'grease', 'additive', 'cleaner', 'jack', 'jack stand', 'wrench',
    'socket set', 'scan tool', 'code reader', 'multimeter', 'funnel',
    
    // Performance & Tuning
    'cold air intake', 'exhaust system', 'chip', 'tune', 'programmer',
    'intercooler', 'blow off valve', 'racing', 'performance', 'sport',
    'turbo kit', 'nitrous', 'headers', 'cat back', 'downpipe',
    
    // Car Care & Detailing
    'car wash', 'wax', 'polish', 'compound', 'ceramic coating', 'microfiber',
    'detailing', 'vacuum', 'pressure washer', 'foam gun', 'tire shine',
    'glass cleaner', 'leather conditioner', 'protectant',
    
    // Truck & SUV Specific
    'truck', 'pickup', 'suv', 'trailer hitch', 'bed liner', 'tonneau cover',
    'running board', 'nerf bar', 'mud flap', 'tow strap', 'winch',
    
    // Brand/Model Keywords
    'ford', 'chevy', 'dodge', 'toyota', 'honda', 'nissan', 'bmw', 'mercedes',
    'audi', 'volkswagen', 'subaru', 'mazda', 'hyundai', 'kia', 'jeep',
    'cadillac', 'buick', 'gmc', 'lincoln', 'acura', 'infiniti', 'lexus'
  ];

  private commercialPatterns = [
    /\b(buy|purchase|order|shop|store)\b/i,
    /\b(price|cost|cheap|expensive|affordable)\b/i,
    /\b(best|top|review|rating|comparison)\b/i,
    /\b(deal|sale|discount|offer|coupon)\b/i,
    /\b(oem|aftermarket|genuine|replacement)\b/i,
    /\b(performance|upgrade|heavy duty|premium)\b/i,
    /\b(universal|compatible|fit|for)\b/i,
    /\b(part|parts|accessory|accessories)\b/i
  ];

  cleanKeyword(keyword: string): string {
    return keyword
      .toLowerCase()
      .trim()
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ');
  }

  isProductRelated(keyword: string): { isProduct: boolean; score: number; reasons: string[] } {
    const cleaned = this.cleanKeyword(keyword);
    const reasons: string[] = [];
    
    // Check for exclude patterns
    for (const pattern of this.excludePatterns) {
      if (pattern.test(cleaned)) {
        reasons.push('excluded pattern');
        return { isProduct: false, score: 0, reasons };
      }
    }

    // Check for product indicators
    let indicatorScore = 0;
    for (const indicator of this.productIndicators) {
      if (cleaned.includes(indicator)) {
        indicatorScore += 1;
        reasons.push(`indicator: ${indicator}`);
      }
    }

    // Check for product categories
    let categoryScore = 0;
    for (const category of this.productCategories) {
      if (cleaned.includes(category)) {
        categoryScore += 2;
        reasons.push(`category: ${category}`);
      }
    }

    // Check for commercial patterns
    let commercialScore = 0;
    for (const pattern of this.commercialPatterns) {
      if (pattern.test(cleaned)) {
        commercialScore += 1;
        reasons.push('commercial intent');
        break;
      }
    }

    const totalScore = indicatorScore + categoryScore + commercialScore;
    const isProduct = totalScore > 0 || commercialScore > 0;

    return { isProduct, score: totalScore, reasons };
  }

  calculateSimilarity(str1: string, str2: string): number {
    // Simple similarity calculation using Jaccard similarity
    const words1 = new Set(str1.split(/\s+/));
    const words2 = new Set(str2.split(/\s+/));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return intersection.size / union.size;
  }

  removeSimilarKeywords(keywords: ProcessedKeyword[], threshold: number): ProcessedKeyword[] {
    const unique: ProcessedKeyword[] = [];
    const processed = new Set<number>();

    for (let i = 0; i < keywords.length; i++) {
      if (processed.has(i)) continue;

      unique.push(keywords[i]);
      
      // Find similar keywords
      for (let j = i + 1; j < keywords.length; j++) {
        if (processed.has(j)) continue;
        
        const similarity = this.calculateSimilarity(
          keywords[i].cleaned,
          keywords[j].cleaned
        );
        
        if (similarity > threshold) {
          processed.add(j);
        }
      }
    }

    return unique;
  }

  processKeywords(inputKeywords: string[], options: ProcessingOptions): ProcessingResult {
    const { similarityThreshold, minWordCount } = options;
    
    // Step 1: Clean and filter keywords
    const processedKeywords: ProcessedKeyword[] = inputKeywords
      .map(keyword => {
        const cleaned = this.cleanKeyword(keyword);
        const wordCount = cleaned.split(/\s+/).length;
        
        if (wordCount < minWordCount) {
          return {
            original: keyword,
            cleaned,
            isProduct: false,
            score: 0,
            reasons: ['too short']
          };
        }

        const analysis = this.isProductRelated(cleaned);
        return {
          original: keyword,
          cleaned,
          isProduct: analysis.isProduct,
          score: analysis.score,
          reasons: analysis.reasons
        };
      })
      .filter(k => k.cleaned.length > 0);

    // Step 2: Remove duplicates
    const uniqueMap = new Map<string, ProcessedKeyword>();
    processedKeywords.forEach(keyword => {
      if (!uniqueMap.has(keyword.cleaned) || keyword.score > uniqueMap.get(keyword.cleaned)!.score) {
        uniqueMap.set(keyword.cleaned, keyword);
      }
    });

    const uniqueKeywords = Array.from(uniqueMap.values());
    
    // Step 3: Remove similar keywords (only for product keywords)
    const productKeywords = uniqueKeywords.filter(k => k.isProduct);
    const nonProductKeywords = uniqueKeywords.filter(k => !k.isProduct);
    
    const finalProductKeywords = this.removeSimilarKeywords(productKeywords, similarityThreshold);
    const finalKeywords = [...finalProductKeywords, ...nonProductKeywords];

    // Calculate stats
    const stats = {
      total: inputKeywords.length,
      filtered: finalProductKeywords.length,
      excluded: nonProductKeywords.length,
      duplicatesRemoved: uniqueKeywords.length - finalKeywords.length
    };

    return {
      keywords: finalKeywords,
      stats
    };
  }
}