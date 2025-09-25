import React, { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

interface Meteor {
  x: number;
  y: number;
  length: number;
  speed: number;
  opacity: number;
  angle: number;
  tail: Array<{ x: number; y: number; opacity: number }>;
}

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
  twinkleSpeed: number;
  twinklePhase: number;
}

const LeoMeteorShower: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const { theme } = useSelector((state: RootState) => state.ui);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const meteors: Meteor[] = [];
    const stars: Star[] = [];
    const maxMeteors = 12;
    const maxStars = 100;

    // 创建星星
    for (let i = 0; i < maxStars; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.8 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }

    // 创建流星的函数
    const createMeteor = (): Meteor => {
      const isFromLeft = Math.random() > 0.5;
      return {
        x: isFromLeft ? -50 : canvas.width + 50,
        y: Math.random() * (canvas.height * 0.6),
        length: Math.random() * 80 + 60,
        speed: Math.random() * 3 + 2,
        opacity: Math.random() * 0.8 + 0.2,
        angle: isFromLeft ? Math.PI / 4 : (3 * Math.PI) / 4,
        tail: [],
      };
    };

    // 初始化流星
    for (let i = 0; i < 3; i++) {
      meteors.push(createMeteor());
    }

    let lastMeteorTime = 0;
    const meteorInterval = 2000 + Math.random() * 3000;

    const animate = (currentTime: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 设置背景渐变
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      if (theme === 'dark') {
        gradient.addColorStop(0, 'rgba(15, 23, 42, 0.3)');
        gradient.addColorStop(0.5, 'rgba(30, 41, 59, 0.2)');
        gradient.addColorStop(1, 'rgba(51, 65, 85, 0.1)');
      } else {
        gradient.addColorStop(0, 'rgba(219, 234, 254, 0.3)');
        gradient.addColorStop(0.5, 'rgba(191, 219, 254, 0.2)');
        gradient.addColorStop(1, 'rgba(147, 197, 253, 0.1)');
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 绘制和更新星星
      stars.forEach((star) => {
        star.twinklePhase += star.twinkleSpeed;
        const twinkle = Math.sin(star.twinklePhase) * 0.3 + 0.7;

        ctx.save();
        ctx.globalAlpha = star.opacity * twinkle;
        ctx.fillStyle = theme === 'dark' ? '#ffffff' : '#3b82f6';
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 添加星光效果
        if (twinkle > 0.8) {
          ctx.save();
          ctx.globalAlpha = (twinkle - 0.8) * 2 * star.opacity;
          ctx.strokeStyle = theme === 'dark' ? '#ffffff' : '#3b82f6';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(star.x - star.size * 3, star.y);
          ctx.lineTo(star.x + star.size * 3, star.y);
          ctx.moveTo(star.x, star.y - star.size * 3);
          ctx.lineTo(star.x, star.y + star.size * 3);
          ctx.stroke();
          ctx.restore();
        }
      });

      // 创建新流星
      if (currentTime - lastMeteorTime > meteorInterval && meteors.length < maxMeteors) {
        meteors.push(createMeteor());
        lastMeteorTime = currentTime;
      }

      // 绘制和更新流星
      meteors.forEach((meteor, index) => {
        // 更新流星尾迹
        meteor.tail.unshift({
          x: meteor.x,
          y: meteor.y,
          opacity: meteor.opacity,
        });

        if (meteor.tail.length > 20) {
          meteor.tail.pop();
        }

        // 移动流星
        const dx = Math.cos(meteor.angle) * meteor.speed;
        const dy = Math.sin(meteor.angle) * meteor.speed;
        meteor.x += dx;
        meteor.y += dy;

        // 绘制流星尾迹
        meteor.tail.forEach((point, i) => {
          const alpha = meteor.opacity * (1 - i / meteor.tail.length) * 0.8;
          const size = (meteor.tail.length - i) / meteor.tail.length * 2;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = theme === 'dark' ? '#60a5fa' : '#3b82f6';
          ctx.beginPath();
          ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        // 绘制流星头部
        ctx.save();
        ctx.globalAlpha = meteor.opacity;

        // 流星核心
        const gradient = ctx.createRadialGradient(
          meteor.x, meteor.y, 0,
          meteor.x, meteor.y, 4
        );
        gradient.addColorStop(0, theme === 'dark' ? '#ffffff' : '#3b82f6');
        gradient.addColorStop(0.5, theme === 'dark' ? '#60a5fa' : '#1d4ed8');
        gradient.addColorStop(1, 'transparent');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(meteor.x, meteor.y, 4, 0, Math.PI * 2);
        ctx.fill();

        // 流星光晕
        ctx.globalAlpha = meteor.opacity * 0.3;
        const haloGradient = ctx.createRadialGradient(
          meteor.x, meteor.y, 0,
          meteor.x, meteor.y, 12
        );
        haloGradient.addColorStop(0, theme === 'dark' ? '#60a5fa' : '#3b82f6');
        haloGradient.addColorStop(1, 'transparent');

        ctx.fillStyle = haloGradient;
        ctx.beginPath();
        ctx.arc(meteor.x, meteor.y, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // 移除超出边界的流星
        if (
          meteor.x < -100 || meteor.x > canvas.width + 100 ||
          meteor.y < -100 || meteor.y > canvas.height + 100
        ) {
          meteors.splice(index, 1);
        }

        // 流星逐渐淡出
        meteor.opacity -= 0.001;
        if (meteor.opacity <= 0) {
          meteors.splice(index, 1);
        }
      });

      // 添加狮子座的特殊效果
      if (Math.random() < 0.001) {
        const specialMeteor = createMeteor();
        specialMeteor.speed *= 1.5;
        specialMeteor.length *= 1.3;
        specialMeteor.opacity = 1;
        meteors.push(specialMeteor);
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{
        background: 'transparent',
      }}
    />
  );
};

export default LeoMeteorShower;