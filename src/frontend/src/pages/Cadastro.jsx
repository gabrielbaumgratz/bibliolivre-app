import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registrarUsuario } from '../services/api';
import AuthLayout from '../components/AuthLayout';
import { GlassButton } from '@/components/glass';
import { ArrowRight } from 'lucide-react';

function CadastroForm() {
  const navigate = useNavigate();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    setCarregando(true);

    try {
      const data = await registrarUsuario(nome, email, senha);
      localStorage.setItem('token', data.token);
      localStorage.setItem(
        'usuario',
        JSON.stringify({ _id: data._id, nome: data.nome, email: data.email })
      );
      navigate('/', { replace: true });
    } catch (error) {
      setErro(error.message || 'Falha ao registrar. Tente outro e-mail ou verifique os dados.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="mb-8 text-center sm:text-left">
        <h2 className="font-rockwell text-3xl sm:text-4xl text-biblio-dark tracking-tight">Criar Conta</h2>
        <p className="mt-2 text-sm text-biblio-medium font-medium leading-relaxed">
          O lugar onde você encontra todos os grandes clássicos para ler gratuitamente. Crie sua conta e comece agora.
        </p>
      </div>

      {erro && (
        <div className="mb-6 p-3.5 rounded-[16px] bg-red-500/10 border border-red-500/30 text-red-800 text-xs">
          {erro}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="nome" className="block text-[11px] font-bold uppercase tracking-wider text-biblio-medium">
            Nome Completo
          </label>
          <input
            id="nome"
            type="text"
            placeholder="Seu nome completo"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            className="w-full bg-white/35 backdrop-blur-[4px] border border-white/60 rounded-[16px] px-4 py-3.5 text-base sm:text-sm focus:outline-none focus:border-biblio-medium focus:ring-2 focus:ring-biblio-sage/40 transition-all placeholder:text-biblio-medium/70 text-biblio-dark shadow-xs"
          />
        </div>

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
            Criar Conta
            <ArrowRight className="w-4 h-4" />
          </GlassButton>
        </div>
      </form>

      <div className="mt-8 pt-6 border-t border-biblio-sage/20 text-center">
        <span className="text-xs text-biblio-medium">Já possui uma conta? </span>
        <Link to="/login" className="text-xs font-bold text-biblio-dark hover:text-biblio-medium underline underline-offset-2 transition-colors">
          Entrar
        </Link>
      </div>
    </div>
  );
}

export default function Cadastro() {
  return (
    <AuthLayout>
      <CadastroForm />
    </AuthLayout>
  );
}
