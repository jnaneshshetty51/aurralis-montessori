import { useState } from 'react';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
    const { signIn, loginAsDemo, error } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await signIn(email, password);
        } catch {
            // error is shown via useAuth error state
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-brand-cream flex items-center justify-center p-6">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="flex flex-col items-center mb-12">
                    <div className="w-20 h-20 bg-white rounded-[24px] flex items-center justify-center shadow-lg shadow-brand-sage/20 mb-6 overflow-hidden border border-brand-charcoal/5">
                        <img src="/logo.jpg" alt="Aurralis Logo" className="w-full h-full object-contain p-2" />
                    </div>
                    <p className="text-brand-charcoal/40 text-sm font-medium mt-2 tracking-wide">
                        Montessori Management System
                    </p>
                </div>

                {/* Card */}
                <div className="bg-white rounded-3xl shadow-xl shadow-brand-charcoal/5 border border-brand-charcoal/5 p-10">
                    <h2 className="text-2xl font-serif font-bold text-brand-charcoal mb-1">Welcome Back</h2>
                    <p className="text-brand-charcoal/40 text-sm font-medium mb-8">Sign in to your admin account</p>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Email */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest">
                                Email Address
                            </label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-charcoal/20 w-4 h-4" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="admin@aurralis.in"
                                    required
                                    className="w-full pl-11 pr-4 py-3.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-brand-charcoal text-sm font-medium placeholder:text-brand-charcoal/25 focus:outline-none focus:border-brand-sage focus:ring-2 focus:ring-brand-sage/10 transition-all"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest">
                                Password
                            </label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-charcoal/20 w-4 h-4" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                    className="w-full pl-11 pr-12 py-3.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-brand-charcoal text-sm font-medium placeholder:text-brand-charcoal/25 focus:outline-none focus:border-brand-sage focus:ring-2 focus:ring-brand-sage/10 transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-charcoal/30 hover:text-brand-charcoal/60 transition-colors"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="bg-red-50 border border-red-100 rounded-2xl px-4 py-3">
                                <p className="text-red-600 text-sm font-medium">{error}</p>
                            </div>
                        )}

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-brand-sage hover:bg-brand-sage/90 disabled:opacity-60 text-white py-4 rounded-2xl font-bold text-sm tracking-wide transition-all shadow-lg shadow-brand-sage/25 mt-2"
                        >
                            {loading ? 'Signing in…' : 'Sign In'}
                        </button>

                        <div className="relative py-2">
                            <div className="absolute inset-0 flex items-center">
                                <span className="w-full border-t border-brand-charcoal/5"></span>
                            </div>
                            <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
                                <span className="bg-white px-4 text-brand-charcoal/20">or</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={loginAsDemo}
                            disabled={loading}
                            className="w-full bg-white hover:bg-brand-cream border border-brand-charcoal/10 text-brand-charcoal py-4 rounded-2xl font-bold text-sm tracking-wide transition-all"
                        >
                            Try Demo Access
                        </button>
                    </form>
                </div>

                <p className="text-center text-brand-charcoal/30 text-xs font-medium mt-8">
                    AurraLIS · Luxury Montessori Bangalore
                </p>
            </div>
        </div>
    );
}
