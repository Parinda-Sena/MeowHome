import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../styles/colors';
import { loginAndGetRole } from '../../api/firebase';

export default function LoginScreen({ onClose, onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (loading) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      Alert.alert('แจ้งเตือน', 'กรุณากรอกอีเมลและรหัสผ่าน');
      return;
    }

    if (!trimmedEmail.includes('@')) {
      Alert.alert('เข้าสู่ระบบไม่สำเร็จ', 'กรุณากรอกอีเมลให้ถูกต้อง');
      return;
    }

    try {
      setLoading(true);
      const result = await loginAndGetRole(trimmedEmail, password);
      if (typeof onLoginSuccess === 'function') {
        onLoginSuccess(result);
      }
    } catch (error) {
      console.warn('Login Firebase Warning:', error?.code || error);
      if (
        error.code === 'auth/invalid-credential' ||
        error.code === 'auth/user-not-found' ||
        error.code === 'auth/wrong-password'
      ) {
        Alert.alert('เข้าสู่ระบบไม่สำเร็จ', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
      } else if (error.code === 'auth/invalid-email') {
        Alert.alert('เข้าสู่ระบบไม่สำเร็จ', 'รูปแบบอีเมลไม่ถูกต้อง');
      } else {
        Alert.alert('เกิดข้อผิดพลาด', error.message || 'ไม่สามารถเข้าสู่ระบบได้');
      }
    } finally {
      setLoading(false);
    }
  };

  const renderPaw = (style, size = 22) => (
    <MaterialCommunityIcons
      name="paw"
      size={size}
      color="rgba(255, 255, 255, 0.35)"
      style={[styles.pawBase, style]}
      pointerEvents="none"
    />
  );

  const renderCardPaw = (style, size = 18) => (
    <MaterialCommunityIcons
      name="paw"
      size={size}
      color="rgba(255, 131, 198, 0.22)"
      style={[styles.pawBase, style]}
      pointerEvents="none"
    />
  );

  return (
    <View style={styles.screen}>
      {/* แถบชมพูด้านบนพร้อมลายอุ้งเท้า */}
      <View style={styles.topBar}>
        {renderPaw({ top: 10, left: 28, transform: [{ rotate: '-20deg' }] }, 24)}
        {renderPaw({ top: 6, left: 105, transform: [{ rotate: '15deg' }] }, 22)}
        {renderPaw({ top: 38, left: 68, transform: [{ rotate: '-10deg' }] }, 24)}
        {renderPaw({ top: 14, left: 185, transform: [{ rotate: '25deg' }] }, 22)}
        {renderPaw({ top: 44, left: 145, transform: [{ rotate: '-15deg' }] }, 26)}
        {renderPaw({ top: 10, right: 85, transform: [{ rotate: '-18deg' }] }, 22)}
        {renderPaw({ top: 40, right: 26, transform: [{ rotate: '20deg' }] }, 24)}
      </View>

      {/* พื้นหลังชมพูอ่อนตรงกลาง */}
      <View style={styles.middleArea}>
        {/* การ์ดสีขาว */}
        <View style={styles.card}>
          {/* ปุ่มกากบาทปิดหน้าต่างมุมขวาบน */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={22} color="#1A1A1A" />
          </TouchableOpacity>

          {/* ลายอุ้งเท้าจางๆ ในการ์ด */}
          {renderCardPaw({ top: 105, left: 28, transform: [{ rotate: '-20deg' }] }, 16)}
          {renderCardPaw({ top: 135, right: 24, transform: [{ rotate: '22deg' }] }, 18)}
          {renderCardPaw({ top: 245, right: 34, transform: [{ rotate: '15deg' }] }, 16)}
          {renderCardPaw({ bottom: 135, left: 72, transform: [{ rotate: '-15deg' }] }, 18)}

          {/* โลโก้ */}
          <View style={styles.logoContainer}>
            <Image
              source={require('../../asset/logo.png')}
              style={styles.logoImage}
              resizeMode="cover"
            />
          </View>

          <Text style={styles.title}>เข้าสู่ระบบ</Text>

          {/* ฟอร์ม */}
          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="อีเมล"
              placeholderTextColor="#B8A9B4"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <View style={styles.passwordWrapper}>
              <TextInput
                style={[styles.input, styles.passwordInput]}
                placeholder="••••••••••••"
                placeholderTextColor="#B8A9B4"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                  size={22}
                  color="#333333"
                />
              </TouchableOpacity>
            </View>

            {/* จำรหัสผ่าน / ลืมรหัสผ่าน */}
            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setRememberMe(!rememberMe)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                </View>
                <Text style={styles.checkboxLabel}>จำรหัสผ่าน</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => Alert.alert('แจ้งเตือน', 'ไปที่หน้าลืมรหัสผ่าน')}
                activeOpacity={0.7}
              >
                <Text style={styles.forgotLink}>ลืมรหัสผ่าน</Text>
              </TouchableOpacity>
            </View>

            {/* ปุ่มเข้าสู่ระบบ */}
            <TouchableOpacity
              style={[styles.btnPrimary, loading && { opacity: 0.7 }]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#1A1A1A" />
              ) : (
                <Text style={styles.btnTextBold}>เข้าสู่ระบบ</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* แถบชมพูด้านล่าง */}
      <View style={styles.bottomBar} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bgPink || '#FFD6EE',
  },
  topBar: {
    width: '100%',
    height: 82,
    backgroundColor: COLORS.headerPink || '#FF85CE',
    position: 'relative',
    overflow: 'hidden',
  },
  bottomBar: {
    width: '100%',
    height: 44,
    backgroundColor: COLORS.headerPink || '#FF85CE',
  },
  pawBase: {
    position: 'absolute',
  },
  middleArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.white || '#FFFFFF',
    borderRadius: 34,
    paddingTop: 28,
    paddingBottom: 32,
    paddingHorizontal: 22,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  closeButton: {
    position: 'absolute',
    top: 18,
    right: 18,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2.5,
    borderColor: '#1A1A1A',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  logoContainer: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#F7EFE6',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 14,
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  title: {
    color: COLORS.primaryPink || '#FF83C6',
    fontSize: 23,
    fontWeight: 'bold',
    marginBottom: 22,
  },
  form: {
    width: '100%',
  },
  input: {
    width: '100%',
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.3,
    borderColor: '#1A1A1A',
    borderRadius: 24,
    paddingHorizontal: 20,
    fontSize: 15,
    color: '#1A1A1A',
    marginBottom: 14,
  },
  passwordWrapper: {
    position: 'relative',
    width: '100%',
    justifyContent: 'center',
    marginBottom: 14,
  },
  passwordInput: {
    marginBottom: 0,
    paddingRight: 48,
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
    height: '100%',
    justifyContent: 'center',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 22,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    borderRadius: 3,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: '#FF83C6',
    borderColor: '#1A1A1A',
  },
  checkboxLabel: {
    fontSize: 13.5,
    color: '#1A1A1A',
    fontWeight: '500',
  },
  forgotLink: {
    fontSize: 13.5,
    color: '#FF2A2A',
    fontWeight: '600',
  },
  btnPrimary: {
    width: '100%',
    height: 50,
    backgroundColor: '#FF83C6',
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnTextBold: {
    color: '#1A1A1A',
    fontSize: 17,
    fontWeight: 'bold',
  },
});