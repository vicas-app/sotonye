import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { 
  Calendar, 
  Clock, 
  User as UserIcon, 
  Settings, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  ChevronRight,
  LogOut,
  Loader2
} from 'lucide-react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

interface UserData {
  name: string;
  photoUrl: string;
  matricNumber: string;
  schoolName: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'student', user.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData);
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        } finally {
          setLoading(false);
        }
      } else {
        navigate('/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const stats = [
    { label: 'Total Classes', value: '24', icon: Calendar, color: 'text-blue-500' },
    { label: 'Attendance Rate', value: '92%', icon: CheckCircle2, color: 'text-emerald-500' },
    { label: 'Missed Sessions', value: '2', icon: XCircle, color: 'text-rose-500' },
  ];

  const recentActivity = [
    { id: 1, title: 'Computer Architecture', time: 'Today, 09:00 AM', status: 'Present' },
    { id: 2, title: 'Data Structures', time: 'Yesterday, 02:00 PM', status: 'Present' },
    { id: 3, title: 'Software Engineering', time: '21 Mar, 11:00 AM', status: 'Absent' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="animate-spin text-emerald-500" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex">
      {/* Desktop Sidebar */}
      <nav className="hidden lg:flex flex-col items-center justify-between w-24 bg-zinc-900/50 border-r border-zinc-800 py-10 fixed h-screen z-50">
        <div className="space-y-8 flex flex-col items-center">
          <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-black mb-8">
            <Calendar size={28} />
          </div>
          <button className="p-4 text-emerald-500 bg-emerald-500/10 rounded-2xl"><Calendar size={24} /></button>
          <button className="p-4 text-zinc-500 hover:text-white transition-colors"><UserIcon size={24} /></button>
          <button className="p-4 text-zinc-500 hover:text-white transition-colors"><Settings size={24} /></button>
        </div>
        <button 
          onClick={handleLogout}
          className="p-4 text-zinc-500 hover:text-rose-500 transition-colors"
        >
          <LogOut size={24} />
        </button>
      </nav>

      <div className="flex-1 lg:pl-24">
        <div className="p-4 sm:p-8 md:p-12 pb-32">
          <div className="max-w-5xl mx-auto">
            {/* Header */}
            <header className="flex justify-between items-center mb-12">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 border-emerald-500/20">
                  {userData?.photoUrl ? (
                    <img src={userData.photoUrl} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-zinc-600">
                      <UserIcon size={24} />
                    </div>
                  )}
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Hello, {userData?.name?.split(' ')[0] || 'Student'}</h1>
                  <div className="flex flex-col">
                    <p className="text-emerald-500 text-[10px] sm:text-xs font-bold uppercase tracking-widest">Benson Idahosa University (BIU)</p>
                    <p className="text-zinc-500 text-[8px] sm:text-[10px] uppercase tracking-widest font-bold">{userData?.matricNumber || 'Student ID'}</p>
                  </div>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="lg:hidden w-10 h-10 sm:w-12 sm:h-12 bg-zinc-900 rounded-full flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
              >
                <LogOut size={20} />
              </button>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Stats & Action */}
              <div className="lg:col-span-7 space-y-8">
                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-3 sm:gap-6">
                  {stats.map((stat, i) => (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="bg-zinc-900/50 border border-zinc-800 p-3 sm:p-6 rounded-2xl text-center"
                    >
                      <stat.icon className={`${stat.color} mx-auto mb-2`} size={20} />
                      <p className="text-xl sm:text-3xl font-bold tracking-tight">{stat.value}</p>
                      <p className="text-[8px] sm:text-[10px] uppercase tracking-widest text-zinc-500 font-medium">{stat.label}</p>
                    </motion.div>
                  ))}
                </div>

                {/* Main Action */}
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => navigate('/capture')}
                  className="w-full bg-emerald-500 text-black p-6 sm:p-10 rounded-3xl flex items-center justify-between shadow-2xl shadow-emerald-500/20 group"
                >
                  <div className="flex items-center gap-4 text-left">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-black rounded-2xl flex items-center justify-center text-emerald-500">
                      <Plus size={24} sm:size={32} />
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-2xl font-bold tracking-tight">Mark Attendance</h2>
                      <p className="text-black/60 text-xs sm:text-sm font-medium uppercase tracking-wide">Scan for current session</p>
                    </div>
                  </div>
                  <ChevronRight size={24} sm:size={32} className="group-hover:translate-x-1 transition-transform" />
                </motion.button>
              </div>

              {/* Right Column: Recent Activity */}
              <div className="lg:col-span-5">
                <section>
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg sm:text-xl font-bold tracking-tight">Recent Activity</h3>
                    <button className="text-emerald-500 text-xs font-bold uppercase tracking-widest">View All</button>
                  </div>
                  <div className="space-y-4">
                    {recentActivity.map((activity, i) => (
                      <motion.div
                        key={activity.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + i * 0.1 }}
                        className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activity.status === 'Present' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                            <Clock size={20} />
                          </div>
                          <div>
                            <h4 className="font-bold tracking-tight text-sm sm:text-base">{activity.title}</h4>
                            <p className="text-zinc-500 text-[10px] sm:text-xs uppercase tracking-widest">{activity.time}</p>
                          </div>
                        </div>
                        <span className={`text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2 py-1 rounded-md ${activity.status === 'Present' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                          {activity.status}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </div>

          {/* Bottom Nav (Mobile Only) */}
          <nav className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-3rem)] max-w-md bg-zinc-900/80 backdrop-blur-xl border border-zinc-800 rounded-3xl p-2 flex justify-around items-center shadow-2xl z-50">
            <button className="p-4 text-emerald-500"><Calendar size={24} /></button>
            <button className="p-4 text-zinc-500 hover:text-white transition-colors"><UserIcon size={24} /></button>
            <button className="p-4 text-zinc-500 hover:text-white transition-colors"><Settings size={24} /></button>
          </nav>
        </div>
      </div>
    </div>
  );
}
