'use client';
import {useEffect} from 'react';
import {API_URL} from '@/lib/api';
import {initMeta} from '@/lib/meta';
export default function MetaPixel(){useEffect(()=>{initMeta(API_URL)},[]);return null}
