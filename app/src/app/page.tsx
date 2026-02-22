'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in and redirect accordingly
    const token = localStorage.getItem('coopercar_token');
    const user = localStorage.getItem('coopercar_user');

    if (token && user) {
      const userData = JSON.parse(user);
      if (userData.perfil === 'gestor') {
        router.push('/gestor');
      } else {
        router.push('/loja');
      }
    } else {
      router.push('/login');
    }
  }, [router]);

  return (
    <div className="loading-screen">
      <div className="spinner"></div>
      <p>Carregando...</p>
    </div>
  );
}
