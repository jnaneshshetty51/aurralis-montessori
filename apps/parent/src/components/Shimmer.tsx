import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';
import { Colors } from '../lib/colors';

interface Props {
    width?: number | string;
    height?: number;
    borderRadius?: number;
    style?: ViewStyle;
}

export function Shimmer({ width = '100%', height = 14, borderRadius = 100, style }: Props) {
    const shimmerAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(shimmerAnim, {
                    toValue: 1,
                    duration: 800,
                    useNativeDriver: true,
                }),
                Animated.timing(shimmerAnim, {
                    toValue: 0,
                    duration: 800,
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, [shimmerAnim]);

    const opacity = shimmerAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.4, 0.9],
    });

    return (
        <Animated.View
            style={[
                styles.shimmer,
                { width: width as any, height, borderRadius, opacity },
                style,
            ]}
        />
    );
}

// Pre-built skeleton card for activity feed loading
export function ActivityCardSkeleton() {
    return (
        <View style={skeletonStyles.card}>
            {/* Header row */}
            <View style={skeletonStyles.header}>
                <Shimmer width={32} height={32} borderRadius={10} />
                <View style={{ flex: 1, gap: 6 }}>
                    <Shimmer width={100} height={11} />
                    <Shimmer width={60} height={9} />
                </View>
                <Shimmer width={50} height={20} borderRadius={100} />
            </View>
            {/* Image placeholder */}
            <Shimmer width="100%" height={160} borderRadius={0} style={{ marginVertical: 0 }} />
            {/* Caption */}
            <View style={skeletonStyles.captionArea}>
                <Shimmer width="90%" height={11} />
                <Shimmer width="65%" height={11} style={{ marginTop: 6 }} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    shimmer: {
        backgroundColor: Colors.charcoal + '12',
    },
});

const skeletonStyles = StyleSheet.create({
    card: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        marginBottom: 14,
        overflow: 'hidden',
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 14,
    },
    captionArea: {
        padding: 14,
        paddingTop: 10,
    },
});
