import React, { useState } from 'react';
import api from '../api/axios.ts';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<any>({}); 
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});

        try {
            const response = await api.post('/auth/login', { email, password });
            localStorage.setItem('token', response.data.token);
            const userRole = response.data.user?.role;

            if (userRole === 'superadmin') {
                navigate('/superadmin-dashboard');
            } else {
                navigate('/dashboard');
            }
        } catch (error: any) {
            if (error.response?.status === 422) {
                setErrors(error.response.data.errors);
            } else {
                alert(error.response?.data?.message || "Xatolik yuz berdi");
            }
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
            <div className="max-w-md w-full p-8 bg-white rounded-2xl shadow-xl">
                <h2 className="text-3xl font-bold text-center text-gray-800 mb-8">Practice System</h2>
                <form onSubmit={handleLogin} className="space-y-5" autoComplete="off">
                    <div>
                        <label className="block text-sm font-semibold text-gray-600">Email</label>
                        <input 
                            type="email" 
                            className="mt-1 block w-full p-3 border border-gray-300 rounded-lg outline-none focus:border-blue-500"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@example.com"
                            autoComplete="new-password"
                        />
                        {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email[0]}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-600">Parol</label>
                        <div className="relative">
                            <input 
                                type={showPassword ? "text" : "password"}
                                className="mt-1 block w-full p-3 pr-10 border border-gray-300 rounded-lg outline-none focus:border-blue-500"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                autoComplete="new-password"
                            />
                            <button
                                type="button"
                                className="absolute right-3 top-4 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password[0]}</p>}
                    </div>
                    <button type="submit" className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors">
                        Kirish
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;