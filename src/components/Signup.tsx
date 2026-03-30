import React, { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, X, Check, RefreshCw, Scan, User, Hash, Loader2, School, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { processIDCard, IDCardData } from '../services/aiService';
import { uploadToCloudinary } from '../services/cloudinaryService';
import { useNavigate, Link } from 'react-router-dom';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

export default function Signup() {
  const [step, setStep] = useState(1); // 1: Info, 2: ID Front, 3: ID Back, 4: Review
  const [email, setEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [extractedData, setExtractedData] = useState<IDCardData | null>(null);
  const [passportImage, setPassportImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraSide, setCameraSide] = useState<'front' | 'back'>('front');

  const webcamRef = useRef<Webcam>(null);
  const navigate = useNavigate();

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      const base64 = imageSrc.split(',')[1];
      if (cameraSide === 'front') {
        setFrontImage(base64);
      } else {
        setBackImage(base64);
      }
      setShowCamera(false);
    }
  }, [webcamRef, cameraSide]);

  const cropPassport = (base64: string, box: [number, number, number, number], rotation: number = 0): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(base64);

        const [ymin, xmin, ymax, xmax] = box;
        const width = img.width;
        const height = img.height;

        const left = (xmin / 1000) * width;
        const top = (ymin / 1000) * height;
        const right = (xmax / 1000) * width;
        const bottom = (ymax / 1000) * height;

        const cropWidth = right - left;
        const cropHeight = bottom - top;

        // Set canvas size based on rotation
        if (rotation === 90 || rotation === 270) {
          canvas.width = cropHeight;
          canvas.height = cropWidth;
        } else {
          canvas.width = cropWidth;
          canvas.height = cropHeight;
        }

        // Apply image enhancement filters
        // Increase contrast and brightness slightly for clarity
        ctx.filter = 'contrast(1.1) brightness(1.05) saturate(1.1)';

        // Handle rotation
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        
        // Draw the cropped area
        ctx.drawImage(
          img,
          left, top, cropWidth, cropHeight, // Source
          -cropWidth / 2, -cropHeight / 2, cropWidth, cropHeight // Destination
        );

        // Reset filters for any subsequent operations if needed
        ctx.filter = 'none';

        resolve(canvas.toDataURL('image/jpeg', 0.95));
      };
      img.src = `data:image/jpeg;base64,${base64}`;
    });
  };

  const handleProcessID = async () => {
    if (!frontImage || !backImage) return;
    setIsProcessing(true);
    try {
      const data = await processIDCard(frontImage, backImage);
      
      if (!data.isValidSchool) {
        setIsProcessing(false);
        alert(`Invalid ID Card. This application only accepts IDs from Benson Idahosa University (BIU). Detected: ${data.schoolName}`);
        return;
      }

      setExtractedData(data);
      
      if (data.passportBox) {
        const cropped = await cropPassport(frontImage, data.passportBox, data.rotation || 0);
        setPassportImage(cropped);
      }
      
      setStep(4);
    } catch (error) {
      console.error('Error processing ID:', error);
      alert('Failed to process ID card. Please try again with clearer images.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (email !== confirmEmail) {
      alert('Emails do not match');
      return;
    }
    
    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    if (!extractedData || !passportImage) {
      alert('ID verification data is missing. Please restart the process.');
      return;
    }

    setIsSigningUp(true);
    try {
      // 1. Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2. Upload passport to Cloudinary
      const photoUrl = await uploadToCloudinary(passportImage);

      // 3. Save profile to Firestore
      const studentPath = `student/${user.uid}`;
      try {
        await setDoc(doc(db, 'student', user.uid), {
          uid: user.uid,
          email: email, // Use state email instead of user.email which can be null
          name: extractedData.name,
          matricNumber: extractedData.matricNumber,
          schoolName: extractedData.schoolName,
          photoUrl: photoUrl,
          role: 'student',
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, studentPath);
      }

      console.log('Signup successful!');
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Signup error:', error);
      let message = 'Failed to create account. Please try again.';
      if (error.code === 'auth/email-already-in-use') {
        message = 'This email is already registered.';
      } else if (error.code === 'auth/weak-password') {
        message = 'Password is too weak.';
      } else if (error.code === 'auth/invalid-email') {
        message = 'Invalid email address.';
      }
      alert(message);
    } finally {
      setIsSigningUp(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 flex flex-col justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="max-w-md mx-auto w-full"
      >
        <div className="mb-8">
          <div className="w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/20">
            <Scan size={32} className="text-black" />
          </div>
          <h1 className="text-4xl font-bold tracking-tighter mb-2">Create Account</h1>
          <p className="text-zinc-400">Step {step} of 4: {step === 1 ? 'Basic Info' : step === 2 ? 'ID Front' : step === 3 ? 'ID Back' : 'Review'}</p>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="space-y-4">
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-500 transition-colors" size={20} />
                  <input
                    type="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:border-emerald-500 transition-all text-white placeholder:text-zinc-600"
                    required
                  />
                </div>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-500 transition-colors" size={20} />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-4 pl-12 pr-12 focus:outline-none focus:border-emerald-500 transition-all text-white placeholder:text-zinc-600"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
              <div className="space-y-3">
                <button
                  onClick={() => setStep(2)}
                  disabled={!email || !password}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  Verify with ID Card (AI)
                </button>
              </div>
            </motion.div>
          )}

          {(step === 2 || step === 3) && (
            <motion.div
              key={`step${step}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 text-center"
            >
              <div className="aspect-[1.6/1] w-full bg-zinc-900 border-2 border-dashed border-zinc-800 rounded-2xl flex flex-col items-center justify-center overflow-hidden relative group">
                {(step === 2 ? frontImage : backImage) ? (
                  <>
                    <img
                      src={`data:image/jpeg;base64,${step === 2 ? frontImage : backImage}`}
                      alt="ID Card"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                      <button
                        onClick={() => {
                          setCameraSide(step === 2 ? 'front' : 'back');
                          setShowCamera(true);
                        }}
                        className="p-3 bg-white text-black rounded-full hover:bg-emerald-500 transition-colors"
                      >
                        <RefreshCw size={24} />
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      setCameraSide(step === 2 ? 'front' : 'back');
                      setShowCamera(true);
                    }}
                    className="flex flex-col items-center gap-4 text-zinc-500 hover:text-emerald-500 transition-colors"
                  >
                    <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center group-hover:bg-emerald-500/10 transition-colors">
                      <Camera size={32} />
                    </div>
                    <span className="font-medium tracking-wide uppercase text-xs">Capture {step === 2 ? 'Front' : 'Back'} of ID</span>
                  </button>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setStep(step - 1)}
                  className="flex-1 bg-zinc-900 hover:bg-zinc-800 text-white font-bold py-4 rounded-xl transition-all active:scale-[0.98]"
                >
                  Back
                </button>
                <button
                  onClick={() => {
                    if (step === 2 && frontImage) setStep(3);
                    else if (step === 3 && backImage) handleProcessID();
                  }}
                  disabled={step === 2 ? !frontImage : !backImage}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-black font-bold py-4 rounded-xl transition-all active:scale-[0.98]"
                >
                  {isProcessing ? <Loader2 className="animate-spin mx-auto" /> : (step === 2 ? 'Next' : 'Verify ID')}
                </button>
              </div>
            </motion.div>
          )}

          {step === 4 && extractedData && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-zinc-800 rounded-xl flex items-center justify-center text-emerald-500 overflow-hidden">
                    {passportImage ? (
                      <img src={passportImage} alt="Passport" className="w-full h-full object-cover" />
                    ) : (
                      <User size={32} />
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Full Name</p>
                    <p className="text-lg font-bold tracking-tight">{extractedData.name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-zinc-800 rounded-xl flex items-center justify-center text-emerald-500">
                    <School size={32} />
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Institution</p>
                    <p className="text-lg font-bold tracking-tight">{extractedData.schoolName}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-zinc-800 rounded-xl flex items-center justify-center text-emerald-500">
                    <Hash size={32} />
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Matric Number</p>
                    <p className="text-lg font-bold tracking-tight font-mono">{extractedData.matricNumber}</p>
                    <p className="text-[10px] text-emerald-500/60 mt-1 flex items-center gap-1">
                      <Check size={10} /> Verified from back barcode
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-500 transition-colors" size={20} />
                  <input
                    type="email"
                    placeholder="Confirm Email address"
                    value={confirmEmail}
                    onChange={(e) => setConfirmEmail(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-4 pl-12 pr-4 focus:outline-none focus:border-emerald-500 transition-all text-white placeholder:text-zinc-600"
                    required
                  />
                </div>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-500 transition-colors" size={20} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-4 pl-12 pr-12 focus:outline-none focus:border-emerald-500 transition-all text-white placeholder:text-zinc-600"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 bg-zinc-900 hover:bg-zinc-800 text-white font-bold py-4 rounded-xl transition-all active:scale-[0.98]"
                >
                  Retake
                </button>
                <button
                  onClick={handleSignup}
                  disabled={isSigningUp || !confirmEmail || !confirmPassword}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-black font-bold py-4 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  {isSigningUp ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    'Complete Signup'
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 text-center space-y-6">
          <p className="text-zinc-400">
            Already have an account?{' '}
            <Link to="/login" className="text-emerald-500 hover:text-emerald-400 font-medium underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>

          {extractedData?.aiMetadata && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="pt-6 border-t border-zinc-900 flex flex-col items-center gap-2"
            >
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-zinc-600 font-bold">
                <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                AI Processing Details
              </div>
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[10px] font-mono text-zinc-500">
                <span className="flex gap-1">
                  <span className="text-zinc-700">MODEL:</span>
                  <span className="text-emerald-500/80">{extractedData.aiMetadata.model}</span>
                </span>
                <span className="flex gap-1">
                  <span className="text-zinc-700">TOKENS:</span>
                  <span>{extractedData.aiMetadata.totalTokens}</span>
                  <span className="text-zinc-800">({extractedData.aiMetadata.promptTokens} in / {extractedData.aiMetadata.responseTokens} out)</span>
                </span>
                {extractedData.rotation !== undefined && (
                  <span className="flex gap-1">
                    <span className="text-zinc-700">ROTATION:</span>
                    <span>{extractedData.rotation}°</span>
                  </span>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Camera Modal */}
      <AnimatePresence>
        {showCamera && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex flex-col"
          >
            <div className="p-4 flex justify-between items-center bg-black/50 backdrop-blur-md">
              <h3 className="font-bold tracking-tight">Capture {cameraSide === 'front' ? 'Front' : 'Back'}</h3>
              <button onClick={() => setShowCamera(false)} className="p-2 hover:bg-zinc-800 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="flex-1 relative flex items-center justify-center overflow-hidden">
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                className="h-full w-full object-cover"
                videoConstraints={{ facingMode: 'environment' }}
                disablePictureInPicture={true}
                forceScreenshotSourceSize={true}
                imageSmoothing={true}
                mirrored={false}
                onUserMedia={() => {}}
                onUserMediaError={(err) => console.error('Webcam error:', err)}
                screenshotQuality={1}
              />
              {/* Overlay for ID card placement */}
              <div className="absolute inset-0 flex items-center justify-center p-8 pointer-events-none">
                <div className="w-full aspect-[1.6/1] border-2 border-emerald-500/50 rounded-2xl relative">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-500 rounded-tl-xl" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-500 rounded-tr-xl" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-500 rounded-bl-xl" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-500 rounded-br-xl" />
                </div>
              </div>
            </div>

            <div className="p-8 bg-black/50 backdrop-blur-md flex justify-center">
              <button
                onClick={capture}
                className="w-20 h-20 bg-white rounded-full flex items-center justify-center border-4 border-zinc-800 active:scale-95 transition-transform"
              >
                <div className="w-16 h-16 bg-white rounded-full border-2 border-black" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
