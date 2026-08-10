"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X, SwitchCamera, AlertCircle } from "lucide-react";
import { GeoLocationData, getCurrentLocation } from "@/features/attendance/geolocation";

interface AttendanceCameraProps {
  absenType: "masuk" | "keluar";
  onClose: () => void;
  onCapture: (photo: string, location: GeoLocationData) => void;
}

function isAbortError(err: unknown) {
  return (
    err instanceof DOMException &&
    (err.name === "AbortError" || err.name === "NotReadableError")
  );
}

export function AttendanceCamera({ absenType, onClose, onCapture }: AttendanceCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startIdRef = useRef(0);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturing, setCapturing] = useState(false);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
  }, []);

  const attachStream = useCallback(async (stream: MediaStream, startId: number) => {
    // Wait until the <video> is actually mounted (avoids race after clearing errors).
    for (let i = 0; i < 20; i++) {
      if (startId !== startIdRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      if (videoRef.current) break;
      await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    }

    const video = videoRef.current;
    if (!video || startId !== startIdRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return false;
    }

    video.srcObject = stream;
    video.muted = true;
    video.setAttribute("playsinline", "true");

    try {
      await video.play();
    } catch (err) {
      // Autoplay can fail once; retry after a short delay once stream is live.
      if (startId !== startIdRef.current) return false;
      await new Promise((r) => setTimeout(r, 150));
      if (startId !== startIdRef.current || !videoRef.current) return false;
      await videoRef.current.play();
    }

    if (startId !== startIdRef.current) return false;
    setCameraReady(true);
    return true;
  }, []);

  const startCamera = useCallback(async (facing: "user" | "environment", isRetry = false) => {
    const startId = ++startIdRef.current;
    setCameraError(null);
    setCameraReady(false);
    stopCamera();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Browser tidak mendukung kamera. Gunakan HTTPS atau localhost.");
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (firstErr) {
        // Fallback: drop size constraints / facingMode ideal — helps some desktop/webcam setups.
        if (isAbortError(firstErr) && !isRetry) {
          await new Promise((r) => setTimeout(r, 200));
          if (startId !== startIdRef.current) return;
          return startCamera(facing, true);
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      if (startId !== startIdRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      const attached = await attachStream(stream, startId);
      if (!attached && startId === startIdRef.current) {
        setCameraError("Kamera terbuka tetapi preview gagal. Ketuk Coba Lagi.");
      }
    } catch (err) {
      if (startId !== startIdRef.current) return;

      // Interrupted start (Strict Mode remount / rapid reopen) — auto-retry once.
      if (isAbortError(err) && !isRetry) {
        await new Promise((r) => setTimeout(r, 250));
        if (startIdRef.current === startId) {
          return startCamera(facing, true);
        }
        return;
      }

      const message =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Akses kamera ditolak. Izinkan kamera di pengaturan browser, lalu ketuk Coba Lagi."
          : err instanceof DOMException && err.name === "NotFoundError"
            ? "Kamera tidak ditemukan pada perangkat ini."
            : "Tidak dapat mengakses kamera. Izinkan akses kamera di pengaturan browser/perangkat.";
      setCameraError(message);
    }
  }, [attachStream, stopCamera]);

  useEffect(() => {
    void startCamera(facingMode);
    return () => {
      startIdRef.current += 1;
      stopCamera();
    };
  }, [facingMode, startCamera, stopCamera]);

  const capture = async () => {
    const video = videoRef.current;
    if (!video || capturing || cameraError || !cameraReady) return;

    setCapturing(true);

    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Gagal memproses foto");

      if (facingMode === "user") {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const photo = canvas.toDataURL("image/jpeg", 0.85);

      const location = await getCurrentLocation();
      startIdRef.current += 1;
      stopCamera();
      onCapture(photo, location);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : "Gagal menyimpan absensi");
      setCapturing(false);
    }
  };

  return (
    <div className="size-full flex flex-col bg-black">
      <div className="relative flex-1 overflow-hidden">
        {/* Keep video always mounted so getUserMedia can attach on first try */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            transform: facingMode === "user" ? "scaleX(-1)" : "none",
            opacity: cameraError || !cameraReady ? 0 : 1,
          }}
        />

        {!cameraError && !cameraReady && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 z-[5]">
            <div className="w-10 h-10 rounded-full border-2 border-white border-t-transparent animate-spin" />
            <p className="text-white/80 text-sm">Menyiapkan kamera...</p>
          </div>
        )}

        {cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center z-[5] bg-black">
            <AlertCircle className="w-12 h-12 text-red-400" />
            <p className="text-white text-sm leading-relaxed">{cameraError}</p>
            <button
              type="button"
              onClick={() => {
                setCapturing(false);
                void startCamera(facingMode);
              }}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white"
              style={{ background: "linear-gradient(135deg,#4338ca,#6d28d9)" }}
            >
              Coba Lagi
            </button>
          </div>
        )}

        {capturing && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3" style={{ background: "rgba(0,0,0,0.7)" }}>
            <div className="w-10 h-10 rounded-full border-2 border-white border-t-transparent animate-spin" />
            <p className="text-white text-sm font-medium">Menyimpan absensi...</p>
          </div>
        )}

        <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 pt-12 pb-4 z-10">
          <button
            type="button"
            onClick={onClose}
            disabled={capturing}
            className="w-11 h-11 flex items-center justify-center rounded-2xl disabled:opacity-50"
            style={{ background: "rgba(0,0,0,0.55)" }}
          >
            <X className="w-5 h-5 text-white" />
          </button>
          <div className="px-4 py-2 rounded-2xl" style={{ background: "rgba(0,0,0,0.55)" }}>
            <p className="text-white text-sm font-bold">
              {absenType === "masuk" ? "Absen Masuk" : "Absen Keluar"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFacingMode((f) => (f === "user" ? "environment" : "user"))}
            disabled={capturing || !!cameraError}
            className="w-11 h-11 flex items-center justify-center rounded-2xl disabled:opacity-50"
            style={{ background: "rgba(0,0,0,0.55)" }}
          >
            <SwitchCamera className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="absolute bottom-0 left-0 right-0 pb-12 flex items-center justify-center z-10">
          <button
            type="button"
            onClick={capture}
            disabled={capturing || !!cameraError || !cameraReady}
            className="rounded-full flex items-center justify-center active:scale-90 disabled:opacity-50 transition-transform"
            style={{
              width: 72,
              height: 72,
              background: "white",
              boxShadow: "0 0 0 4px rgba(255,255,255,0.3)",
            }}
          >
            <div className="w-14 h-14 rounded-full border-[3px] border-black/10 bg-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
