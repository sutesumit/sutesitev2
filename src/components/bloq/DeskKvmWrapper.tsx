"use client";
import React from 'react';
import dynamic from 'next/dynamic';

const DeskKvm = dynamic(() => import('@/games/desk-kvm'), {
  ssr: false,
  loading: () => <div className="h-72 bg-ascii-placeholder animate-pulse rounded-lg" />,
});

export default DeskKvm;
