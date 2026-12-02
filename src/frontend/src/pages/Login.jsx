import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUsuario } from '../services/api';
import AuthLayout from '../components/AuthLayout';
import { GlassButton } from '@/components/glass';
import { ArrowRight } from 'lucide-react';

function LoginForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    setCarregando(true);

    try {
      const data = await loginUsuario(email, senha);
      localStorage.setItem('token', data.token);
      localStorage.setItem(
        'usuario',
        JSON.stringify({ _id: data._id, nome: data.nome, email: data.email })
      );
      navigate('/', { replace: true });
    } catch (error) {
      setErro(error.message || 'Credenciais inválidas. Verifique os dados informados.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="mb-8 text-center sm:text-left">
        <h2 className="font-rockwell text-3xl sm:text-4xl text-biblio-dark tracking-tight">Entrar</h2>
        <p className="mt-2 text-sm text-biblio-medium font-medium leading-relaxed">
          O lugar onde você encontra todos os livros para ler e organizar suas leituras favoritas.
        </p>
      </div>

      {erro && (
        <div className="mb-6 p-3.5 rounded-[14px] bg-red-500/10 border border-red-500/30 text-red-800 text-xs">
          {erro}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-[11px] font-bold uppercase tracking-wider text-biblio-medium">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            placeholder="nome@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full bg-white/35 backdrop-blur-[4px] border border-white/60 rounded-[16px] px-4 py-3.5 text-base sm:text-sm focus:outline-none focus:border-biblio-medium focus:ring-2 focus:ring-biblio-sage/40 transition-all placeholder:text-biblio-medium/70 text-biblio-dark shadow-xs"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="senha" className="block text-[11px] font-bold uppercase tracking-wider text-biblio-medium">
            Senha
          </label>
          <input
            id="senha"
            type="password"
            placeholder="••••••••"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
            className="w-full bg-white/35 backdrop-blur-[4px] border border-white/60 rounded-[16px] px-4 py-3.5 text-base sm:text-sm focus:outline-none focus:border-biblio-medium focus:ring-2 focus:ring-biblio-sage/40 transition-all placeholder:text-biblio-medium/70 text-biblio-dark shadow-xs"
          />
        </div>

        <div className="pt-3">
          <GlassButton type="submit" variante="primario" disabled={carregando} className="w-full !h-12">
            Entrar
            <ArrowRight className="w-4 h-4" />
          </GlassButton>
        </div>
      </form>

      <div className="mt-8 pt-6 border-t border-biblio-sage/20 text-center">
        <span className="text-xs text-biblio-medium">Não tem conta? </span>
        <Link to="/cadastro" className="text-xs font-bold text-biblio-dark hover:text-biblio-medium underline underline-offset-2 transition-colors">
          Cadastre-se
        </Link>
      </div>
    </div>
  );
}

export default function Login() {
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}
