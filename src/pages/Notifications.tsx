import { useEffect, useState } from 'react';
import api from '../api/axios';
import { Bell, CheckCheck, Loader2, Info } from 'lucide-react';

interface Notification {
    id: string;
    data: {
        title: string;
        message: string;
    };
    read_at: string | null;
    created_at: string;
}

const Notifications = () => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchNotifications = async () => {
        try {
            const res = await api.get('/notifications/list');
            setNotifications(res.data.data?.data || []);
        } catch (error) {
            console.error("Notifications fetch error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    const markAsRead = async () => {
        try {
            await api.post('/notifications/read-all');
            fetchNotifications();
            // Headerdagi countni yangilash uchun event yuboramiz
            window.dispatchEvent(new CustomEvent('notifications-updated'));
        } catch (error) {
            console.error("Mark as read error:", error);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="animate-spin text-blue-600" size={32} />
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 flex items-center gap-3">
                        <Bell className="text-blue-600" />
                        Bildirishnomalar
                    </h1>
                    <p className="text-gray-500 mt-1">Tizimdagi so'nggi yangiliklar va xabarlar</p>
                </div>
                {notifications.some(n => !n.read_at) && (
                    <button 
                        onClick={markAsRead}
                        className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-green-500 text-green-600 rounded-2xl font-bold hover:bg-green-500 hover:text-white transition-all active:scale-95 shadow-sm"
                    >
                        <CheckCheck size={20} />
                        Hammasini o'qilgan deb belgilash
                    </button>
                )}
            </div>

            <div className="space-y-4">
                {notifications.length > 0 ? (
                    notifications.map((notification) => (
                        <div 
                            key={notification.id} 
                            className={`p-6 rounded-3xl border-2 transition-all ${
                                notification.read_at 
                                ? 'bg-white border-gray-100 opacity-70' 
                                : 'bg-white border-blue-100 shadow-lg shadow-blue-50 relative'
                            }`}
                        >
                            {!notification.read_at && (
                                <div className="absolute top-6 right-6 w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                            )}
                            <div className="flex gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                                    notification.read_at ? 'bg-gray-50 text-gray-400' : 'bg-blue-50 text-blue-600'
                                }`}>
                                    <Info size={24} />
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <h3 className={`font-black text-lg ${notification.read_at ? 'text-gray-600' : 'text-gray-900'}`}>
                                            {notification.data.title}
                                        </h3>
                                        <span className="text-xs text-gray-400 font-bold uppercase tracking-tighter">
                                            {new Date(notification.created_at).toLocaleString('uz-UZ')}
                                        </span>
                                    </div>
                                    <p className={`mt-2 leading-relaxed ${notification.read_at ? 'text-gray-500' : 'text-gray-700'}`}>
                                        {notification.data.message}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="bg-white p-16 rounded-[3rem] border-4 border-dashed border-gray-100 text-center">
                        <div className="w-20 h-20 bg-gray-50 text-gray-300 rounded-3xl flex items-center justify-center mx-auto mb-6">
                            <Bell size={40} />
                        </div>
                        <h2 className="text-2xl font-black text-gray-400 uppercase tracking-widest">Hozircha xabarlar yo'q</h2>
                        <p className="text-gray-400 mt-2">Yangi bildirishnomalar paydo bo'lganda bu yerda ko'rinadi</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Notifications;
