import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Crown } from 'lucide-react-native';

interface ChampionBadgeProps {
  status: 'Champion' | 'Leader';
  size?: 'sm' | 'md';
}

export function ChampionBadge({ status, size = 'sm' }: ChampionBadgeProps) {
  const isChampion = status === 'Champion';
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        isChampion ? styles.championBadge : styles.leaderBadge,
        isSmall ? styles.badgeSm : styles.badgeMd
      ]}
    >
      <Crown
        size={isSmall ? 12 : 14}
        color={isChampion ? '#B45309' : '#15803D'}
        strokeWidth={2.5}
      />
      <Text
        style={[
          styles.text,
          isChampion ? styles.championText : styles.leaderText,
          isSmall ? styles.textSm : styles.textMd
        ]}
      >
        {status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    gap: 4
  },
  badgeSm: {
    paddingVertical: 2,
    paddingHorizontal: 8
  },
  badgeMd: {
    paddingVertical: 4,
    paddingHorizontal: 10
  },
  championBadge: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A'
  },
  leaderBadge: {
    backgroundColor: '#DCFCE7',
    borderColor: '#BBF7D0'
  },
  text: {
    fontWeight: '700'
  },
  championText: {
    color: '#B45309'
  },
  leaderText: {
    color: '#15803D'
  },
  textSm: {
    fontSize: 11
  },
  textMd: {
    fontSize: 12
  }
});
