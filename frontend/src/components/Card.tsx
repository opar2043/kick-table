import React from 'react';
import { View, Pressable, StyleSheet, ViewStyle } from 'react-native';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  variant?: 'default' | 'surface' | 'highlight';
}

export function Card({
  children,
  onPress,
  style,
  variant = 'default'
}: CardProps) {
  const getBgColor = () => {
    if (variant === 'surface') return '#F7FAF8';
    if (variant === 'highlight') return '#F0FDF4';
    return '#FFFFFF';
  };

  const getBorderColor = () => {
    if (variant === 'highlight') return '#DCFCE7';
    return '#E5EDE8';
  };

  const cardStyle = [
    styles.card,
    {
      backgroundColor: getBgColor(),
      borderColor: getBorderColor()
    },
    style
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          cardStyle,
          {
            opacity: pressed ? 0.92 : 1,
            transform: [{ scale: pressed ? 0.99 : 1 }]
          }
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2
  }
});
