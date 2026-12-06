"use client";
import React from 'react';
import dynamic from 'next/dynamic';

const DeskZoom = dynamic(() => import('@/games/desk-kvm/DeskZoom'), {
  ssr: false,
  loading: () => <div className="h-40 bg-ascii-placeholder animate-pulse rounded-lg" />,
});

export default DeskZoom;
