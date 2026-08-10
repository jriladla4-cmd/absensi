/**
 * Liveness check utilities for selfie photos
 * These functions provide basic checks that can be enhanced with ML models
 */

export interface LivenessResult {
  isLive: boolean;
  confidence: number; // 0-100
  checks: {
    hasFace: boolean;
    faceSizeRatio: number;
    brightness: number;
    sharpness: number;
    eyeOpenness?: number;
    mouthOpenness?: number;
    headPose?: { yaw: number; pitch: number; roll: number };
  };
  warnings: string[];
}

/**
 * Basic liveness check using image analysis
 * In production, this should be replaced with a proper ML model (e.g., TensorFlow.js face-api.js)
 */
export async function checkLiveness(imageData: string): Promise<LivenessResult> {
  const warnings: string[] = [];
  let confidence = 0;

  try {
    // Convert base64 to image for analysis
    const img = await loadImage(imageData);
    
    // Create canvas for analysis
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // Check 1: Brightness analysis
    const brightness = analyzeBrightness(imageData);
    if (brightness < 30) {
      warnings.push("Foto terlalu gelap");
      confidence -= 15;
    } else if (brightness > 220) {
      warnings.push("Foto terlalu terang (overexposed)");
      confidence -= 10;
    } else {
      confidence += 10;
    }
    
    // Check 2: Sharpness/blur detection
    const sharpness = analyzeSharpness(imageData);
    if (sharpness < 50) {
      warnings.push("Foto buram/blur");
      confidence -= 20;
    } else {
      confidence += 15;
    }
    
    // Check 3: Face detection (basic - using canvas)
    // In production, use face-api.js or similar
    const faceResult = await detectFaceBasic(imageData, canvas.width, canvas.height);
    if (!faceResult.hasFace) {
      warnings.push("Wajah tidak terdeteksi");
      confidence -= 40;
    } else {
      confidence += 20;
      
      // Check face size ratio
      if (faceResult.faceSizeRatio < 0.15) {
        warnings.push("Wajah terlalu kecil dalam frame");
        confidence -= 10;
      } else if (faceResult.faceSizeRatio > 0.8) {
        warnings.push("Wajah terlalu besar/terlalu dekat");
        confidence -= 10;
      } else {
        confidence += 10;
      }
    }
    
    // Check 4: Screen photo detection (moiré pattern)
    const hasMoire = detectMoirePattern(imageData);
    if (hasMoire) {
      warnings.push("Terdeteksi pola moiré - kemungkinan foto layar");
      confidence -= 30;
    } else {
      confidence += 10;
    }
    
    // Check 5: Printed photo detection (texture analysis)
    const isPrinted = detectPrintedPhoto(imageData);
    if (isPrinted) {
      warnings.push("Terdeteksi tekstur kertas - kemungkinan foto cetak");
      confidence -= 25;
    } else {
      confidence += 10;
    }
    
  } catch (error) {
    warnings.push(`Error analisis: ${error}`);
    confidence -= 50;
  }
  
  confidence = Math.max(0, Math.min(100, confidence + 50)); // Base 50 + checks
  
  return {
    isLive: confidence >= 60,
    confidence,
    checks: {
      hasFace: true, // Would be from face detection
      faceSizeRatio: 0.3,
      brightness: 128,
      sharpness: 100,
    },
    warnings,
  };
}

/**
 * Load image from base64 data URL
 */
function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

/**
 * Analyze image brightness (0-255)
 */
function analyzeBrightness(imageData: ImageData): number {
  const data = imageData.data;
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    // Luminance formula
    sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  return sum / (data.length / 4);
}

/**
 * Analyze image sharpness using Laplacian variance
 */
function analyzeSharpness(imageData: ImageData): number {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  
  // Convert to grayscale
  const gray = new Float32Array(width * height);
  for (let i = 0; i < data.length; i += 4) {
    gray[i / 4] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  
  // Laplacian kernel
  let variance = 0;
  let mean = 0;
  let count = 0;
  
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const laplacian = 
        -gray[idx - width] - gray[idx + width] - gray[idx - 1] - gray[idx + 1] 
        + 4 * gray[idx];
      mean += laplacian;
      count++;
    }
  }
  
  mean /= count;
  
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const laplacian = 
        -gray[idx - width] - gray[idx + width] - gray[idx - 1] - gray[idx + 1] 
        + 4 * gray[idx];
      variance += (laplacian - mean) ** 2;
    }
  }
  
  return Math.sqrt(variance / count);
}

/**
 * Basic face detection using simple heuristics
 * In production, use face-api.js or MediaPipe Face Detection
 */
async function detectFaceBasic(
  imageData: ImageData, 
  width: number, 
  height: number
): Promise<{ hasFace: boolean; faceSizeRatio: number }> {
  // This is a placeholder - real implementation would use ML
  // For now, we assume face is present if image has skin-tone colors in center region
  const data = imageData.data;
  const centerX = Math.floor(width / 2);
  const centerY = Math.floor(height / 2);
  const radius = Math.min(width, height) / 4;
  
  let skinPixels = 0;
  let totalPixels = 0;
  
  for (let y = centerY - radius; y < centerY + radius; y++) {
    for (let x = centerX - radius; x < centerX + radius; x++) {
      if (x >= 0 && x < width && y >= 0 && y < height) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        
        // Simple skin tone detection (very basic)
        if (r > 95 && g > 40 && b > 20 && 
            r > g && r > b && 
            Math.abs(r - g) > 15) {
          skinPixels++;
        }
        totalPixels++;
      }
    }
  }
  
  const skinRatio = skinPixels / totalPixels;
  const hasFace = skinRatio > 0.15; // Threshold
  const faceSizeRatio = Math.min(1, skinRatio * 2);
  
  return { hasFace, faceSizeRatio };
}

/**
 * Detect moiré pattern (indicates photo of screen)
 */
function detectMoirePattern(imageData: ImageData): boolean {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  
  // Simple frequency analysis - check for regular patterns
  // This is a simplified version
  let patternScore = 0;
  
  // Check horizontal lines
  for (let y = 0; y < height - 1; y += 2) {
    let lineDiff = 0;
    for (let x = 0; x < width - 1; x++) {
      const idx1 = (y * width + x) * 4;
      const idx2 = (y * width + x + 1) * 4;
      const gray1 = 0.299 * data[idx1] + 0.587 * data[idx1 + 1] + 0.114 * data[idx1 + 2];
      const gray2 = 0.299 * data[idx2] + 0.587 * data[idx2 + 1] + 0.114 * data[idx2 + 2];
      lineDiff += Math.abs(gray1 - gray2);
    }
    if (lineDiff < width * 5) patternScore++;
  }
  
  // Check vertical lines
  for (let x = 0; x < width - 1; x += 2) {
    let lineDiff = 0;
    for (let y = 0; y < height - 1; y++) {
      const idx1 = (y * width + x) * 4;
      const idx2 = ((y + 1) * width + x) * 4;
      const gray1 = 0.299 * data[idx1] + 0.587 * data[idx1 + 1] + 0.114 * data[idx1 + 2];
      const gray2 = 0.299 * data[idx2] + 0.587 * data[idx2 + 1] + 0.114 * data[idx2 + 2];
      lineDiff += Math.abs(gray1 - gray2);
    }
    if (lineDiff < height * 5) patternScore++;
  }
  
  return patternScore > (width + height) / 10;
}

/**
 * Detect printed photo texture
 */
function detectPrintedPhoto(imageData: ImageData): boolean {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  
  // Check for halftone/dot patterns common in printed photos
  let dotPatternScore = 0;
  
  // Sample small regions for regular dot patterns
  for (let y = 10; y < height - 10; y += 20) {
    for (let x = 10; x < width - 10; x += 20) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      
      // Check neighbors for regular pattern
      const neighbors = [
        (y * width + x + 1) * 4,
        (y * width + x - 1) * 4,
        ((y + 1) * width + x) * 4,
        ((y - 1) * width + x) * 4,
      ];
      
      let similarCount = 0;
      for (const n of neighbors) {
        if (n >= 0 && n < data.length - 3) {
          const nr = data[n];
          const ng = data[n + 1];
          const nb = data[n + 2];
          const diff = Math.abs(r - nr) + Math.abs(g - ng) + Math.abs(b - nb);
          if (diff < 30) similarCount++;
        }
      }
      
      if (similarCount >= 3) dotPatternScore++;
    }
  }
  
  return dotPatternScore > (width * height) / 2000;
}

/**
 * Server-side liveness check (for Node.js environment)
 * This would use a proper ML model like face-api.js with Node.js
 */
export async function checkLivenessServerSide(
  imageBuffer: Buffer,
  options?: { modelPath?: string }
): Promise<LivenessResult> {
  // Placeholder for server-side implementation
  // Would use face-api.js, TensorFlow.js Node, or similar
  return {
    isLive: true,
    confidence: 80,
    checks: {
      hasFace: true,
      faceSizeRatio: 0.3,
      brightness: 128,
      sharpness: 100,
    },
    warnings: ["Server-side liveness check not fully implemented - using fallback"],
  };
}