// mockDB.ts - نظام تخزين محاكي بدلاً من Firebase
import { UserProfile, ServerInstance, RechargeRequest, Activity, GlobalSettings, ServerFile, DatabaseInstance, BackupInstance } from './types';

// المفاتيح المستخدمة في localStorage
const STORAGE_KEYS = {
  USERS: 'mock_users',
  SERVERS: 'mock_servers',
  RECHARGE_REQUESTS: 'mock_recharge_requests',
  ACTIVITIES: 'mock_activities',
  SETTINGS: 'mock_settings',
  SERVER_FILES: 'mock_server_files',
  DATABASES: 'mock_databases',
  BACKUPS: 'mock_backups',
  CURRENT_USER: 'mock_current_user',
};

// دالة مساعدة للحصول على البيانات من localStorage
const getData = <T>(key: string): T[] => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

// دالة مساعدة لحفظ البيانات في localStorage
const setData = <T>(key: string, data: T[]): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

// دالة لتوليد ID فريد
const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// دالة للحصول على الوقت الحالي
const now = () => new Date().toISOString();

// تهيئة البيانات الافتراضية
const initializeMockData = () => {
  // التحقق إذا كانت البيانات موجودة مسبقاً
  if (localStorage.getItem(STORAGE_KEYS.USERS)) return;

  // مستخدم أدمن افتراضي
  const adminUser: UserProfile = {
    uid: 'admin-001',
    email: 'admin@omarhost.com',
    displayName: 'المشرف',
    photoURL: null,
    plan: 'unlimited',
    serverCount: 0,
    balance: 10000,
    role: 'admin',
    createdAt: now(),
  };

  // مستخدم عادي افتراضي
  const regularUser: UserProfile = {
    uid: 'user-001',
    email: 'user@example.com',
    displayName: 'مستخدم تجريبي',
    photoURL: null,
    plan: 'free',
    serverCount: 0,
    balance: 500,
    role: 'user',
    createdAt: now(),
  };

  // إعدادات افتراضية
  const defaultSettings: GlobalSettings = {
    isSiteClosed: false,
    premiumPlanPrice: 300,
    allowFreePlans: true,
    allowPremiumPlans: true,
    exemptedEmails: [],
    siteName: 'OMAR HOST',
    maintenanceMessage: '',
    announcement: '',
    defaultBalance: 0,
    maxFreeServers: 1,
    transferNumber: '0912345678',
    contactUsername: '@RLH55',
  };

  setData(STORAGE_KEYS.USERS, [adminUser, regularUser]);
  setData(STORAGE_KEYS.SETTINGS, [defaultSettings]);
  setData(STORAGE_KEYS.SERVERS, []);
  setData(STORAGE_KEYS.RECHARGE_REQUESTS, []);
  setData(STORAGE_KEYS.ACTIVITIES, []);
  setData(STORAGE_KEYS.SERVER_FILES, []);
  setData(STORAGE_KEYS.DATABASES, []);
  setData(STORAGE_KEYS.BACKUPS, []);
};

// استدعاء التهيئة
initializeMockData();

// مصادقة المستخدمين
export const mockAuth = {
  currentUser: null as UserProfile | null,

  signIn: (email: string, password: string): Promise<UserProfile> => {
    return new Promise((resolve, reject) => {
      const users = getData<UserProfile>(STORAGE_KEYS.USERS);
      const user = users.find(u => u.email === email);
      
      // في النظام المحاكي، كلمة المرور تكون "password" للمستخدمين العاديين
      // و "admin123" للمشرف
      const isValidPassword = 
        (email === 'admin@omarhost.com' && password === 'admin123') ||
        (email === 'user@example.com' && password === 'password') ||
        (user && password === 'password');
      
      if (user && isValidPassword) {
        mockAuth.currentUser = user;
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        resolve(user);
      } else {
        reject(new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة'));
      }
    });
  },

  signUp: (email: string, password: string, displayName: string): Promise<UserProfile> => {
    return new Promise((resolve, reject) => {
      const users = getData<UserProfile>(STORAGE_KEYS.USERS);
      
      if (users.find(u => u.email === email)) {
        reject(new Error('هذا البريد الإلكتروني مستخدم بالفعل'));
        return;
      }

      if (password.length < 8) {
        reject(new Error('كلمة المرور يجب أن تكون 8 أحرف على الأقل'));
        return;
      }

      const newUser: UserProfile = {
        uid: generateId(),
        email,
        displayName,
        photoURL: null,
        plan: 'free',
        serverCount: 0,
        balance: 0,
        role: 'user',
        createdAt: now(),
      };

      users.push(newUser);
      setData(STORAGE_KEYS.USERS, users);
      
      // تسجيل نشاط إنشاء الحساب
      const activities = getData<Activity>(STORAGE_KEYS.ACTIVITIES);
      activities.push({
        id: generateId(),
        uid: newUser.uid,
        type: 'account_created',
        description: `تم إنشاء حساب جديد باسم: ${displayName} (البريد: ${email})`,
        createdAt: now(),
      });
      setData(STORAGE_KEYS.ACTIVITIES, activities);

      mockAuth.currentUser = newUser;
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(newUser));
      resolve(newUser);
    });
  },

  signOut: (): Promise<void> => {
    return new Promise((resolve) => {
      mockAuth.currentUser = null;
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      resolve();
    });
  },

  onAuthStateChanged: (callback: (user: UserProfile | null) => void): (() => void) => {
    const storedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (storedUser) {
      mockAuth.currentUser = JSON.parse(storedUser);
      callback(mockAuth.currentUser);
    } else {
      callback(null);
    }
    return () => {};
  },
};

// دالة للحصول على مستخدم بواسطة ID
export const getUserById = (uid: string): UserProfile | undefined => {
  const users = getData<UserProfile>(STORAGE_KEYS.USERS);
  return users.find(u => u.uid === uid);
};

// دالة لتحديث مستخدم
export const updateUser = (uid: string, updates: Partial<UserProfile>): void => {
  const users = getData<UserProfile>(STORAGE_KEYS.USERS);
  const index = users.findIndex(u => u.uid === uid);
  if (index !== -1) {
    users[index] = { ...users[index], ...updates };
    setData(STORAGE_KEYS.USERS, users);
    
    // تحديث المستخدم الحالي إذا كان هو نفسه
    if (mockAuth.currentUser?.uid === uid) {
      mockAuth.currentUser = users[index];
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(users[index]));
    }
  }
};

// دالة للحصول على جميع المستخدمين
export const getAllUsers = (): UserProfile[] => {
  return getData<UserProfile>(STORAGE_KEYS.USERS);
};

// دالة لحذف مستخدم
export const deleteUser = (uid: string): void => {
  const users = getData<UserProfile>(STORAGE_KEYS.USERS);
  setData(STORAGE_KEYS.USERS, users.filter(u => u.uid !== uid));
};

// دوال السيرفرات
export const getServers = (ownerId?: string): ServerInstance[] => {
  const servers = getData<ServerInstance>(STORAGE_KEYS.SERVERS);
  if (ownerId) {
    return servers.filter(s => s.ownerId === ownerId);
  }
  return servers;
};

export const getServerById = (id: string): ServerInstance | undefined => {
  const servers = getData<ServerInstance>(STORAGE_KEYS.SERVERS);
  return servers.find(s => s.id === id);
};

export const createServer = (server: Omit<ServerInstance, 'id' | 'createdAt'>): ServerInstance => {
  const servers = getData<ServerInstance>(STORAGE_KEYS.SERVERS);
  const newServer: ServerInstance = {
    ...server,
    id: generateId(),
    createdAt: now(),
  };
  servers.push(newServer);
  setData(STORAGE_KEYS.SERVERS, servers);
  
  // تحديث عدد السيرفرات للمستخدم
  const user = getUserById(server.ownerId);
  if (user) {
    updateUser(server.ownerId, { serverCount: (user.serverCount || 0) + 1 });
  }
  
  return newServer;
};

export const updateServer = (id: string, updates: Partial<ServerInstance>): void => {
  const servers = getData<ServerInstance>(STORAGE_KEYS.SERVERS);
  const index = servers.findIndex(s => s.id === id);
  if (index !== -1) {
    servers[index] = { ...servers[index], ...updates };
    setData(STORAGE_KEYS.SERVERS, servers);
  }
};

export const deleteServer = (id: string): void => {
  const servers = getData<ServerInstance>(STORAGE_KEYS.SERVERS);
  const server = servers.find(s => s.id === id);
  const filtered = servers.filter(s => s.id !== id);
  setData(STORAGE_KEYS.SERVERS, filtered);
  
  // حذف الملفات المرتبطة بالسيرفر
  const files = getData<ServerFile>(STORAGE_KEYS.SERVER_FILES);
  setData(STORAGE_KEYS.SERVER_FILES, files.filter(f => f.serverId !== id));
  
  // حذف قواعد البيانات المرتبطة
  const dbs = getData<DatabaseInstance>(STORAGE_KEYS.DATABASES);
  setData(STORAGE_KEYS.DATABASES, dbs.filter(d => d.serverId !== id));
  
  // حذف النسخ الاحتياطية المرتبطة
  const backups = getData<BackupInstance>(STORAGE_KEYS.BACKUPS);
  setData(STORAGE_KEYS.BACKUPS, backups.filter(b => b.serverId !== id));
  
  // تحديث عدد السيرفرات للمستخدم
  if (server) {
    const user = getUserById(server.ownerId);
    if (user) {
      updateUser(server.ownerId, { serverCount: Math.max(0, (user.serverCount || 0) - 1) });
    }
  }
};

// دوال طلبات الشحن
export const getRechargeRequests = (): RechargeRequest[] => {
  return getData<RechargeRequest>(STORAGE_KEYS.RECHARGE_REQUESTS);
};

export const getRechargeRequestsByUser = (uid: string): RechargeRequest[] => {
  const requests = getData<RechargeRequest>(STORAGE_KEYS.RECHARGE_REQUESTS);
  return requests.filter(r => r.uid === uid);
};

export const createRechargeRequest = (request: Omit<RechargeRequest, 'id' | 'createdAt'>): RechargeRequest => {
  const requests = getData<RechargeRequest>(STORAGE_KEYS.RECHARGE_REQUESTS);
  const newRequest: RechargeRequest = {
    ...request,
    id: generateId(),
    createdAt: now(),
  };
  requests.push(newRequest);
  setData(STORAGE_KEYS.RECHARGE_REQUESTS, requests);
  return newRequest;
};

export const updateRechargeRequest = (id: string, status: 'pending' | 'approved' | 'rejected'): void => {
  const requests = getData<RechargeRequest>(STORAGE_KEYS.RECHARGE_REQUESTS);
  const index = requests.findIndex(r => r.id === id);
  if (index !== -1) {
    requests[index] = { ...requests[index], status };
    setData(STORAGE_KEYS.RECHARGE_REQUESTS, requests);
  }
};

// دوال الأنشطة
export const getActivities = (limit?: number): Activity[] => {
  const activities = getData<Activity>(STORAGE_KEYS.ACTIVITIES);
  const sorted = activities.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return limit ? sorted.slice(0, limit) : sorted;
};

export const getActivitiesByUser = (uid: string, limit?: number): Activity[] => {
  const activities = getData<Activity>(STORAGE_KEYS.ACTIVITIES);
  const filtered = activities.filter(a => a.uid === uid);
  const sorted = filtered.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return limit ? sorted.slice(0, limit) : sorted;
};

export const addActivity = (activity: Omit<Activity, 'id' | 'createdAt'>): Activity => {
  const activities = getData<Activity>(STORAGE_KEYS.ACTIVITIES);
  const newActivity: Activity = {
    ...activity,
    id: generateId(),
    createdAt: now(),
  };
  activities.push(newActivity);
  setData(STORAGE_KEYS.ACTIVITIES, activities);
  return newActivity;
};

// دوال الإعدادات العامة
export const getGlobalSettings = (): GlobalSettings => {
  const settings = getData<GlobalSettings>(STORAGE_KEYS.SETTINGS);
  const defaultSettings: GlobalSettings = {
    isSiteClosed: false,
    premiumPlanPrice: 300,
    allowFreePlans: true,
    allowPremiumPlans: true,
    exemptedEmails: [],
    siteName: 'OMAR HOST',
    maintenanceMessage: '',
    announcement: '',
    defaultBalance: 0,
    maxFreeServers: 1,
    transferNumber: '0912345678',
    contactUsername: '@RLH55',
  };
  return settings[0] || defaultSettings;
};

export const updateGlobalSettings = (updates: Partial<GlobalSettings>): void => {
  const settings = getData<GlobalSettings>(STORAGE_KEYS.SETTINGS);
  const current = settings[0] || getGlobalSettings();
  const updated = { ...current, ...updates };
  setData(STORAGE_KEYS.SETTINGS, [updated]);
};

// دوال الملفات
export const getServerFiles = (serverId: string, path: string = '/'): ServerFile[] => {
  const files = getData<ServerFile>(STORAGE_KEYS.SERVER_FILES);
  return files.filter(f => f.serverId === serverId && f.path === path);
};

export const getAllServerFiles = (serverId: string): ServerFile[] => {
  const files = getData<ServerFile>(STORAGE_KEYS.SERVER_FILES);
  return files.filter(f => f.serverId === serverId);
};

export const createServerFile = (file: Omit<ServerFile, 'id' | 'updatedAt'>): ServerFile => {
  const files = getData<ServerFile>(STORAGE_KEYS.SERVER_FILES);
  const newFile: ServerFile = {
    ...file,
    id: generateId(),
    updatedAt: now(),
  };
  files.push(newFile);
  setData(STORAGE_KEYS.SERVER_FILES, files);
  return newFile;
};

export const updateServerFile = (id: string, updates: Partial<ServerFile>): void => {
  const files = getData<ServerFile>(STORAGE_KEYS.SERVER_FILES);
  const index = files.findIndex(f => f.id === id);
  if (index !== -1) {
    files[index] = { ...files[index], ...updates, updatedAt: now() };
    setData(STORAGE_KEYS.SERVER_FILES, files);
  }
};

export const deleteServerFile = (id: string): void => {
  const files = getData<ServerFile>(STORAGE_KEYS.SERVER_FILES);
  setData(STORAGE_KEYS.SERVER_FILES, files.filter(f => f.id !== id));
};

// دوال قواعد البيانات
export const getServerDatabases = (serverId: string): DatabaseInstance[] => {
  const dbs = getData<DatabaseInstance>(STORAGE_KEYS.DATABASES);
  return dbs.filter(d => d.serverId === serverId);
};

export const createDatabase = (db: Omit<DatabaseInstance, 'id' | 'createdAt'>): DatabaseInstance => {
  const dbs = getData<DatabaseInstance>(STORAGE_KEYS.DATABASES);
  const newDb: DatabaseInstance = {
    ...db,
    id: generateId(),
    createdAt: now(),
  };
  dbs.push(newDb);
  setData(STORAGE_KEYS.DATABASES, dbs);
  return newDb;
};

export const deleteDatabase = (id: string): void => {
  const dbs = getData<DatabaseInstance>(STORAGE_KEYS.DATABASES);
  setData(STORAGE_KEYS.DATABASES, dbs.filter(d => d.id !== id));
};

// دوال النسخ الاحتياطية
export const getServerBackups = (serverId: string): BackupInstance[] => {
  const backups = getData<BackupInstance>(STORAGE_KEYS.BACKUPS);
  return backups.filter(b => b.serverId === serverId);
};

export const createBackup = (backup: Omit<BackupInstance, 'id' | 'createdAt'>): BackupInstance => {
  const backups = getData<BackupInstance>(STORAGE_KEYS.BACKUPS);
  const newBackup: BackupInstance = {
    ...backup,
    id: generateId(),
    createdAt: now(),
  };
  backups.push(newBackup);
  setData(STORAGE_KEYS.BACKUPS, backups);
  return newBackup;
};

export const deleteBackup = (id: string): void => {
  const backups = getData<BackupInstance>(STORAGE_KEYS.BACKUPS);
  setData(STORAGE_KEYS.BACKUPS, backups.filter(b => b.id !== id));
};