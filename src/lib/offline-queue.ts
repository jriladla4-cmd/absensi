/**
 * Offline support with local queue for attendance submissions
 * Uses IndexedDB to store pending requests when offline
 */

interface QueuedAttendanceRequest {
  id: string;
  type: "check_in" | "check_out";
  photo: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  address: string;
  altitude?: number;
  speed?: number;
  heading?: number;
  timestamp: number;
  retryCount: number;
  createdAt: number;
}

interface QueuedCorrectionRequest {
  id: string;
  attendanceId?: number;
  dateKey: string;
  correctionType: "check_in" | "check_out" | "both" | "status" | "location";
  requestedCheckIn?: string;
  requestedCheckOut?: string;
  requestedStatus?: string;
  requestedLocation?: string;
  requestedLatitude?: number;
  requestedLongitude?: number;
  reason: string;
  attachment?: string;
  retryCount: number;
  createdAt: number;
}

const DB_NAME = "attendance-offline-db";
const DB_VERSION = 1;
const ATTENDANCE_STORE = "attendance-queue";
const CORRECTION_STORE = "correction-queue";

let dbPromise: Promise<IDBDatabase> | null = null;

function getDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      if (!db.objectStoreNames.contains(ATTENDANCE_STORE)) {
        const store = db.createObjectStore(ATTENDANCE_STORE, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt");
        store.createIndex("type", "type");
      }
      
      if (!db.objectStoreNames.contains(CORRECTION_STORE)) {
        const store = db.createObjectStore(CORRECTION_STORE, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt");
        store.createIndex("dateKey", "dateKey");
      }
    };
  });
  
  return dbPromise;
}

/** Add attendance request to offline queue */
export async function queueAttendanceRequest(
  request: Omit<QueuedAttendanceRequest, "id" | "retryCount" | "createdAt">
): Promise<string> {
  const db = await getDb();
  const id = `att_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const queued: QueuedAttendanceRequest = {
    ...request,
    id,
    retryCount: 0,
    createdAt: Date.now(),
  };
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(ATTENDANCE_STORE, "readwrite");
    const store = transaction.objectStore(ATTENDANCE_STORE);
    const request = store.add(queued);
    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(request.error);
  });
}

/** Add correction request to offline queue */
export async function queueCorrectionRequest(
  request: Omit<QueuedCorrectionRequest, "id" | "retryCount" | "createdAt">
): Promise<string> {
  const db = await getDb();
  const id = `cor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const queued: QueuedCorrectionRequest = {
    ...request,
    id,
    retryCount: 0,
    createdAt: Date.now(),
  };
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CORRECTION_STORE, "readwrite");
    const store = transaction.objectStore(CORRECTION_STORE);
    const request = store.add(queued);
    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(request.error);
  });
}

/** Get all queued attendance requests */
export async function getQueuedAttendanceRequests(): Promise<QueuedAttendanceRequest[]> {
  const db = await getDb();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(ATTENDANCE_STORE, "readonly");
    const store = transaction.objectStore(ATTENDANCE_STORE);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Get all queued correction requests */
export async function getQueuedCorrectionRequests(): Promise<QueuedCorrectionRequest[]> {
  const db = await getDb();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CORRECTION_STORE, "readonly");
    const store = transaction.objectStore(CORRECTION_STORE);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Remove attendance request from queue */
export async function removeQueuedAttendanceRequest(id: string): Promise<void> {
  const db = await getDb();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(ATTENDANCE_STORE, "readwrite");
    const store = transaction.objectStore(ATTENDANCE_STORE);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/** Remove correction request from queue */
export async function removeQueuedCorrectionRequest(id: string): Promise<void> {
  const db = await getDb();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CORRECTION_STORE, "readwrite");
    const store = transaction.objectStore(CORRECTION_STORE);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/** Update retry count for attendance request */
export async function incrementAttendanceRetryCount(id: string): Promise<void> {
  const db = await getDb();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(ATTENDANCE_STORE, "readwrite");
    const store = transaction.objectStore(ATTENDANCE_STORE);
    const getRequest = store.get(id);
    getRequest.onsuccess = () => {
      const item = getRequest.result;
      if (item) {
        item.retryCount++;
        const putRequest = store.put(item);
        putRequest.onsuccess = () => resolve();
        putRequest.onerror = () => reject(putRequest.error);
      } else {
        resolve();
      }
    };
    getRequest.onerror = () => reject(getRequest.error);
  });
}

/** Update retry count for correction request */
export async function incrementCorrectionRetryCount(id: string): Promise<void> {
  const db = await getDb();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CORRECTION_STORE, "readwrite");
    const store = transaction.objectStore(CORRECTION_STORE);
    const getRequest = store.get(id);
    getRequest.onsuccess = () => {
      const item = getRequest.result;
      if (item) {
        item.retryCount++;
        const putRequest = store.put(item);
        putRequest.onsuccess = () => resolve();
        putRequest.onerror = () => reject(putRequest.error);
      } else {
        resolve();
      }
    };
    getRequest.onerror = () => reject(getRequest.error);
  });
}

/** Clear all queues */
export async function clearAllQueues(): Promise<void> {
  const db = await getDb();
  
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([ATTENDANCE_STORE, CORRECTION_STORE], "readwrite");
    const attendanceStore = transaction.objectStore(ATTENDANCE_STORE);
    const correctionStore = transaction.objectStore(CORRECTION_STORE);
    
    const clear1 = attendanceStore.clear();
    const clear2 = correctionStore.clear();
    
    let completed = 0;
    const checkComplete = () => {
      completed++;
      if (completed === 2) resolve();
    };
    
    clear1.onsuccess = checkComplete;
    clear1.onerror = () => reject(clear1.error);
    clear2.onsuccess = checkComplete;
    clear2.onerror = () => reject(clear2.error);
  });
}

/** Get queue stats */
export async function getQueueStats(): Promise<{
  attendanceCount: number;
  correctionCount: number;
  oldestAttendance: number | null;
  oldestCorrection: number | null;
}> {
  const [attendance, corrections] = await Promise.all([
    getQueuedAttendanceRequests(),
    getQueuedCorrectionRequests(),
  ]);
  
  return {
    attendanceCount: attendance.length,
    correctionCount: corrections.length,
    oldestAttendance: attendance.length > 0 ? Math.min(...attendance.map(a => a.createdAt)) : null,
    oldestCorrection: corrections.length > 0 ? Math.min(...corrections.map(c => c.createdAt)) : null,
  };
}

/** Sync queue with server */
export async function syncQueue(
  apiBaseUrl: string,
  getAuthToken: () => Promise<string>
): Promise<{
  attendance: { success: number; failed: number };
  corrections: { success: number; failed: number };
}> {
  const token = await getAuthToken();
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  
  let attendanceSuccess = 0;
  let attendanceFailed = 0;
  let correctionsSuccess = 0;
  let correctionsFailed = 0;
  
  // Sync attendance queue
  const attendanceQueue = await getQueuedAttendanceRequests();
  for (const item of attendanceQueue) {
    if (item.retryCount >= 5) {
      // Max retries reached, remove from queue
      await removeQueuedAttendanceRequest(item.id);
      attendanceFailed++;
      continue;
    }
    
    try {
      const response = await fetch(`${apiBaseUrl}/api/attendance`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          type: item.type === "check_in" ? "masuk" : "keluar",
          photo: item.photo,
          latitude: item.latitude,
          longitude: item.longitude,
          accuracy: item.accuracy,
          address: item.address,
          altitude: item.altitude,
          speed: item.speed,
          heading: item.heading,
          timestamp: item.timestamp,
        }),
      });
      
      if (response.ok) {
        await removeQueuedAttendanceRequest(item.id);
        attendanceSuccess++;
      } else {
        await incrementAttendanceRetryCount(item.id);
        attendanceFailed++;
      }
    } catch {
      await incrementAttendanceRetryCount(item.id);
      attendanceFailed++;
    }
  }
  
  // Sync correction queue
  const correctionQueue = await getQueuedCorrectionRequests();
  for (const item of correctionQueue) {
    if (item.retryCount >= 5) {
      await removeQueuedCorrectionRequest(item.id);
      correctionsFailed++;
      continue;
    }
    
    try {
      const response = await fetch(`${apiBaseUrl}/api/attendance/corrections`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          attendanceId: item.attendanceId,
          dateKey: item.dateKey,
          correctionType: item.correctionType,
          requestedCheckIn: item.requestedCheckIn,
          requestedCheckOut: item.requestedCheckOut,
          requestedStatus: item.requestedStatus,
          requestedLocation: item.requestedLocation,
          requestedLatitude: item.requestedLatitude,
          requestedLongitude: item.requestedLongitude,
          reason: item.reason,
          attachment: item.attachment,
        }),
      });
      
      if (response.ok) {
        await removeQueuedCorrectionRequest(item.id);
        correctionsSuccess++;
      } else {
        await incrementCorrectionRetryCount(item.id);
        correctionsFailed++;
      }
    } catch {
      await incrementCorrectionRetryCount(item.id);
      correctionsFailed++;
    }
  }
  
  return {
    attendance: { success: attendanceSuccess, failed: attendanceFailed },
    corrections: { success: correctionsSuccess, failed: correctionsFailed },
  };
}

/** Auto-sync when online */
export function setupAutoSync(
  apiBaseUrl: string,
  getAuthToken: () => Promise<string>,
  intervalMs = 30000
): () => void {
  let intervalId: ReturnType<typeof setInterval>;
  
  const sync = async () => {
    if (!navigator.onLine) return;
    await syncQueue(apiBaseUrl, getAuthToken);
  };
  
  // Initial sync
  sync();
  
  // Periodic sync
  intervalId = setInterval(sync, intervalMs);
  
  // Sync on online event
  window.addEventListener("online", sync);
  
  // Return cleanup function
  return () => {
    clearInterval(intervalId);
    window.removeEventListener("online", sync);
  };
}

/** React hook for offline queue (if using React) */
export function useOfflineQueue() {
  // This would be implemented as a React hook
  // For now, returning the functions directly
  return {
    queueAttendanceRequest,
    queueCorrectionRequest,
    getQueuedAttendanceRequests,
    getQueuedCorrectionRequests,
    removeQueuedAttendanceRequest,
    removeQueuedCorrectionRequest,
    getQueueStats,
    syncQueue,
    setupAutoSync,
  };
}