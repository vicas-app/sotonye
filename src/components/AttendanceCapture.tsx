import React, { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, X, CheckCircle2, ArrowLeft, Loader2, Scan } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AttendanceCapture() {
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showCamera, setShowCamera] = useState(true);
  const webcamRef = useRef<Webcam>(null);
  const navigate = useNavigate();

  const capture = useCallback(() => {
    setIsCapturing(true);
    // Simulate attendance capture logic (e.g., face match or QR scan)
    setTimeout(() => {
      setIsCapturing(false);
      setIsSuccess(true);
      setShowCamera(false);
    }, 2000);
  }, [webcamRef]);

  return (
    <div className="min-h-screen bg-black text-white p-6 flex flex-col">
      <header className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate('/dashboard')}
          className="w-10 h-10 bg-zinc-900 rounded-full flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-xl font-bold tracking-tight">Mark Attendance</h1>
          <p className="text-emerald-500 text-[10px] uppercase tracking-widest font-bold">Benson Idahosa University (BIU)</p>
        </div>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {showCamera && (
            <motion.div
              key="camera"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-md aspect-square bg-zinc-900 rounded-3xl overflow-hidden relative border-2 border-zinc-800 shadow-2xl"
            >
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                className="w-full h-full object-cover"
                videoConstraints={{ facingMode: 'user' }}
                onUserMedia={() => {}}
                onUserMediaError={(err) => console.error('Webcam error:', err)}
                disablePictureInPicture={true}
                forceScreenshotSourceSize={true}
                imageSmoothing={true}
                mirrored={true}
                screenshotQuality={1}
              />
              
              {/* Scanning Overlay */}
              <div className="absolute inset-0 flex items-center justify-center p-12 pointer-events-none">
                <div className="w-full h-full border-2 border-emerald-500/30 rounded-full relative overflow-hidden">
                  <motion.div
                    animate={{ top: ['0%', '100%', '0%'] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                    className="absolute left-0 right-0 h-0.5 bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]"
                  />
                </div>
              </div>

              {isCapturing && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
                  <Loader2 className="animate-spin text-emerald-500" size={48} />
                  <p className="text-emerald-500 font-bold uppercase tracking-widest text-xs">Verifying Identity...</p>
                </div>
              )}
            </motion.div>
          )}

          {isSuccess && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-6"
            >
              <div className="w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/40">
                <CheckCircle2 size={48} className="text-black" />
              </div>
              <div>
                <h2 className="text-3xl font-bold tracking-tight mb-2">Success!</h2>
                <p className="text-zinc-400">Attendance marked for <span className="text-white font-medium">Computer Architecture</span></p>
              </div>
              <button
                onClick={() => navigate('/dashboard')}
                className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold py-4 px-8 rounded-2xl transition-all active:scale-[0.98]"
              >
                Back to Dashboard
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showCamera && (
        <div className="mt-12 text-center">
          <button
            onClick={capture}
            disabled={isCapturing}
            className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center border-4 border-zinc-900 shadow-2xl shadow-emerald-500/20 active:scale-90 transition-transform disabled:opacity-50"
          >
            <Camera size={32} className="text-black" />
          </button>
          <p className="mt-4 text-zinc-500 text-xs font-medium uppercase tracking-widest">Position your face in the circle</p>
        </div>
      )}
    </div>
  );
}
