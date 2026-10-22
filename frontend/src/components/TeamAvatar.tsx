import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const PALETTE = [
  '#16A34A', // Green
  '#0284C7', // Sky Blue
  '#7C3AED', // Violet
  '#DB2777', // Pink
  '#EA580C', // Orange
  '#0D9488', // Teal
  '#4F46E5', // Indigo
  '#CA8A04'  // Amber
];

function getAvatarColor(name: string): string {
  if (!name) return PALETTE[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % PALETTE.length;
  return PALETTE[index];
}

interface TeamAvatarProps {
  name: string;
  size?: number;
}

export function TeamAvatar({ name, size = 36 }: TeamAvatarProps) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  const bgColor = getAvatarColor(name);
  const fontSize = Math.round(size * 0.44);

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bgColor
        }
      ]}
    >
      <Text style={[styles.text, { fontSize }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF'
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '700'
  }
});
