import React, { useState } from 'react';
import { Formik, Form, Field } from 'formik';
import * as yup from 'yup';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { UseAuth } from '../context/AuthContext.jsx';
import './Login.css';

const schema = yup.object().shape({
  email: yup
    .string()
    .required('Email is required')
    .matches(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9-]+\.[a-zA-Z]{2,}$/, 'Invalid email'),
  password: yup.string().required('Password is required')
});

export default function Login() {
  const navigate = useNavigate();
  const { login } = UseAuth();
  const [focused, setFocused] = useState(null);

  return (
    <div className="login-card">
      <h2 className="login-title">Log in</h2>
      <Formik
        initialValues={{ email: '', password: '' }}
        validationSchema={schema}
        onSubmit={async (values, { setSubmitting }) => {
          try {
            const res = await api.post('/user/signin', {
              email: values.email.trim().toLowerCase(),
              password: values.password
            });
            if (res.status === 200) {
              const { token, user } = res.data;
              const normalizedToken = (token || '').toString().trim().replace(/^Bearer\s+/i, '');
              login(normalizedToken, user);
              toast.success('Logged in successfully');
              navigate('/');
            }
          } catch (err) {
            toast.error(err.response?.data?.message || 'Login failed');
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, errors, touched, handleBlur }) => (
          <Form>
            <div>
              <Field
                name="email"
                type="email"
                placeholder="Email"
                onFocus={() => setFocused('email')}
                onBlur={(e) => { setFocused(null); handleBlur(e); }}
              />
              {touched.email && errors.email && focused !== 'email' && (
                <p className="error">{errors.email}</p>
              )}
            </div>
            <div>
              <Field
                name="password"
                type="password"
                placeholder="Password"
                onFocus={() => setFocused('password')}
                onBlur={(e) => { setFocused(null); handleBlur(e); }}
              />
              {touched.password && errors.password && focused !== 'password' && (
                <p className="error">{errors.password}</p>
              )}
            </div>
            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Logging in...' : 'Login'}
            </button>
            <p className="center" style={{ color: '#d1d5db' }}>
              Don't have an account? <Link to="/signup" className="link">Sign up</Link>
            </p>
          </Form>
        )}
      </Formik>
    </div>
  );
}
