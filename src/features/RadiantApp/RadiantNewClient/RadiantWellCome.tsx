import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { hScale, wScale } from '../../../utils/styles/dimensions';
import FastImage from 'react-native-fast-image';
import { APP_URLS, IMAGE_BASE_URL } from '../../../utils/network/urls';
import useAxiosHook from '../../../utils/network/AxiosClient';

const RadiantWellCome = () => {

  const fullText = "Radiant Cash Management Services Limited";

  const [displayedText, setDisplayedText] = useState('');
  const [latestVersion, setLatestVersion] = useState('');

  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const { get } = useAxiosHook();

  // 🔥 Fetch version
  useEffect(() => {
    const fetchVersion = async () => {
      try {
        const version = await get({ url: APP_URLS.current_version });
        setLatestVersion(version?.currentversion || '');
      } catch (error) {
        console.log('Version fetch error:', error);
      }
    };
    fetchVersion();
  }, []);

  // 🔥 Logo + Text Animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1.2,
        duration: 1500,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // 🔥 Typing Effect
  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      setDisplayedText((prev) => prev + fullText[index]);
      index++;
      if (index >= fullText.length) clearInterval(interval);
    }, 30);

    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.main}>
      <View style={styles.container}>

        {/* 🔥 Logo with Animation */}
        <Animated.View
          style={{
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
            alignItems: 'center',
          }}
        >
          <FastImage
            style={styles.logo}
            source={{
              uri: `${IMAGE_BASE_URL}radiant.png`,
              priority: FastImage.priority.high,
              cache: FastImage.cacheControl.immutable,
            }}
            resizeMode={FastImage.resizeMode.contain}
          />
        </Animated.View>

        {/* 🔥 Text Section */}
        <Animated.View
          style={{
            opacity: opacityAnim,
            marginTop: hScale(20),
          }}
        >
          <Text style={styles.text}>Welcome To</Text>

          <Text style={styles.text2}>
            {displayedText}
          </Text>
        </Animated.View>

      </View>

      {/* 🔥 Version */}
      <Text style={styles.prevText}>
        App Version : V{latestVersion || '1.0.0'}
      </Text>

    </View>
  );
};

export default RadiantWellCome;

const styles = StyleSheet.create({
  main: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'space-between',
  },

  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: wScale(10),
  },

  logo: {
    height: wScale(120),
    width: wScale(120),
  },

  text: {
    fontSize: wScale(16),
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
    letterSpacing: 2,
  },

  text2: {
    fontSize: wScale(14),
    fontWeight: '600',
    color: '#000',
    textAlign: 'center',
    marginTop: hScale(5),
  },

  prevText: {
    fontSize: wScale(13),
    color: '#555',
    textAlign: 'center',
    marginBottom: hScale(20),
  },
});