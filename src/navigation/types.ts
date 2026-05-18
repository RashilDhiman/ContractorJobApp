export type RootStackParamList = {
  Landing: undefined;
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  Jobs: undefined;
  JobForm: {clientJobId?: string};
  JobDetail: {
    clientJobId: string;
    initialTab?: 'overview' | 'notes' | 'video';
  };
};
