import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import API_BASE from '../api';
import { Coffee, Users, Clock, Flame, Utensils, IndianRupee } from 'lucide-react';

const Canteen = () => {
    const [checkIns, setCheckIns] = useState([]);

    const fetchLogs = useCallback(
        () =>
            axios
                .get(`${API_BASE}/api/nfc/logs`)
                .then((res) => {
                    const logs = Array.isArray(res.data) ? res.data : [];
                    setCheckIns(logs.filter((log) => log.scan_type === 'CANTEEN_PAYMENT'));
                })
                .catch((err) => {
                    console.error('Failed to fetch canteen logs', err);
                }),
        []
    );

    useEffect(() => {
        fetchLogs();
        const interval = setInterval(fetchLogs, 3000);
        return () => clearInterval(interval);
    }, [fetchLogs]);

    const formatTime = (value) =>
        value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';

    const todayTotal = checkIns.reduce((sum, log) => sum + (log.amount || 0), 0);

    return (
        <div className="flex bg-campus-bg min-h-screen font-sans text-campus-text transition-colors duration-300">
            <Sidebar />

            <div className="ml-64 flex-1 p-8">
                <div className="flex justify-between items-end mb-8">
                    <div>
                        <h1 className="text-3xl font-extrabold text-campus-text flex items-center gap-3">
                            <Coffee className="text-orange-500" size={32} />
                            Smart Canteen
                        </h1>
                        <p className="text-campus-secondary mt-1">Live Crowd Density & Wait Time Analytics</p>
                    </div>
                    <div className="bg-orange-500/10 text-orange-500 px-4 py-2 rounded-xl font-bold border border-orange-500/20 flex items-center gap-2">
                        <Flame size={18} /> Peak Hours
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-campus-card p-6 rounded-2xl shadow-sm border border-campus-border flex items-center gap-4">
                        <div className="bg-orange-100 p-4 rounded-xl text-orange-600"><Users size={28} /></div>
                        <div>
                            <p className="text-sm text-campus-secondary font-bold uppercase">Live Check-ins</p>
                            <h2 className="text-3xl font-extrabold text-campus-text">{checkIns.length}</h2>
                        </div>
                    </div>
                    <div className="bg-campus-card p-6 rounded-2xl shadow-sm border border-campus-border flex items-center gap-4">
                        <div className="bg-blue-100 p-4 rounded-xl text-blue-600"><Clock size={28} /></div>
                        <div>
                            <p className="text-sm text-campus-secondary font-bold uppercase">Est. Wait Time</p>
                            <h2 className="text-3xl font-extrabold text-campus-text">{Math.max(1, Math.round(checkIns.length / 3))} Min</h2>
                        </div>
                    </div>
                    <div className="bg-campus-card p-6 rounded-2xl shadow-sm border border-campus-border flex items-center gap-4">
                        <div className="bg-green-100 p-4 rounded-xl text-green-600"><IndianRupee size={28} /></div>
                        <div>
                            <p className="text-sm text-campus-secondary font-bold uppercase">Today's Revenue</p>
                            <h2 className="text-3xl font-extrabold text-campus-text">₹{todayTotal}</h2>
                        </div>
                    </div>
                </div>

                <div className="bg-campus-card rounded-3xl p-6 shadow-sm border border-campus-border">
                    <h3 className="font-bold text-lg text-campus-text mb-4 flex items-center gap-2">
                        <Utensils size={20} className="text-campus-primary" /> Recent Check-ins
                    </h3>

                    {checkIns.length === 0 ? (
                        <div className="text-campus-secondary p-4 bg-campus-bg rounded-xl border border-campus-border">
                            Waiting for the first canteen check-in...
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {checkIns.slice(0, 8).map((log, idx) => (
                                <div key={log.id ?? idx} className="flex justify-between items-center p-4 bg-campus-bg rounded-xl border border-campus-border">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-black">
                                            {(log.user_name || '?').charAt(0)}
                                        </div>
                                        <div>
                                            <div className="font-bold text-campus-text">{log.user_name || 'Unknown'}</div>
                                            <div className="text-xs text-campus-secondary">{log.rfid_uid}</div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-xs text-campus-secondary block">{formatTime(log.timestamp)}</span>
                                        <span className={`text-xs font-bold ${log.status === 'GRANTED' ? 'text-green-500' : 'text-red-500'}`}>
                                            {log.status === 'GRANTED' ? `₹${log.amount}` : 'DENIED'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Canteen;