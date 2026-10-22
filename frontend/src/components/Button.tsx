import React from 'react';
import {
  Pressable,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle
} from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  style,
  textStyle
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  const isOutline = variant === 'outline';
  const isDanger = variant === 'danger';

  const isDisabled = disabled || loading;

  const getBackgroundColor = (pressed: boolean) => {
    if (isDisabled) return isOutline ? 'transparent' : '#E2E8F0';
    if (isPrimary) return pressed ? '#15803D' : '#16A34A';
    if (isSecondary) return pressed ? '#DCFCE7' : '#F0FDF4';
    if (isDanger) return pressed ? '#B91C1C' : '#DC2626';
    if (isOutline) return pressed ? '#F8FAFC' : 'transparent';
    return '#16A34A';
  };

  const getTextColor = () => {
    if (isDisabled) return '#94A3B8';
    if (isPrimary || isDanger) return '#FFFFFF';
    if (isSecondary) return '#15803D';
    if (isOutline) return '#0F172A';
    return '#FFFFFF';
  };

  const getBorderColor = () => {
    if (isOutline) return isDisabled ? '#E2E8F0' : '#CBD5E1';
    return 'transparent';
  };

  const height = size === 'sm' ? 40 : size === 'lg' ? 52 : 46;
  const paddingHorizontal = size === 'sm' ? 16 : size === 'lg' ? 24 : 20;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 16 : 14;
  const borderRadius = size === 'sm' ? 10 : size === 'lg' ? 14 : 12;

  const shadowStyle =
    isPrimary && !isDisabled
      ? styles.primaryShadow
      : isDanger && !isDisabled
      ? styles.dangerShadow
      : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        shadowStyle,
        {
          height,
          paddingHorizontal,
          borderRadius,
          backgroundColor: getBackgroundColor(pressed),
          borderColor: getBorderColor(),
          borderWidth: isOutline ? 1.5 : 0,
          opacity: isDisabled ? 0.75 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
          alignSelf: fullWidth ? 'stretch' : 'auto',
          width: fullWidth ? '100%' : undefined
        },
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={isPrimary || isDanger ? '#FFFFFF' : '#16A34A'}
        />
      ) : (
        <>
          {icon && iconPosition === 'left' && <>{icon}</>}
          <Text
            style={[
              styles.text,
              {
                color: getTextColor(),
                fontSize,
                marginLeft: icon && iconPosition === 'left' ? 8 : 0,
                marginRight: icon && iconPosition === 'right' ? 8 : 0
              },
              textStyle
            ]}
          >
            {title}
          </Text>
          {icon && iconPosition === 'right' && <>{icon}</>}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryShadow: {
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3
  },
  dangerShadow: {
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.2
  }
});
