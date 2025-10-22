import api from "../utils/api";
import "./Signup.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { Formik, Form, Field } from "formik";
import * as yup from "yup";

function Signup() {
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const navigate = useNavigate();


  const UserSchema = yup.object().shape({
    name: yup
      .string()
      .required("Name is required")
      .min(3, "Name must be at least 3 characters")
      .matches(
        /^[A-Za-z]+(?: [A-Za-z]+)*$/,
        "Name must contain only alphabets and one space (no extra spaces)"
      ),
    email: yup
      .string()
      .required("Email is required")
      .matches(
        /^[a-zA-Z0-9._-]+@[a-zA-Z0-9-]+\.[a-zA-Z]{2,}$/,
        "Invalid email format"
      ),
    dob: yup
      .date()
      .typeError("Please select a valid date of birth")
      .required("Date of birth is required"),
    password: yup
      .string()
      .required("Password is required")
      .min(8, "Password must be at least 8 characters")
      .matches(
        /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,14}$/,
        "Password must be 8-14 chars, with letters, numbers & a special character"
      ),
    confirmPassword: yup
      .string()
      .required("Confirm password is required")
      .oneOf([yup.ref("password")], "Passwords do not match"),
  });

  const blockSpace = (e) => {
    if (e.key === " ") {
      e.preventDefault();
    }
  };

  return (
    <div className="app-container">
      <Formik
        initialValues={{
          name: "",
          email: "",
          dob: "",
          password: "",
          confirmPassword: "",
        }}
        validationSchema={UserSchema}
        validateOnChange={true}
        validateOnBlur={true}
        onSubmit={async (values, { setSubmitting, resetForm }) => {
          const userPayload = {
            name: values.name.trim(),
            email: values.email.trim().toLowerCase(),
            dob: values.dob ? new Date(values.dob).toISOString() : undefined,
            password: values.password,
          };

          try {
            const res = await api.post(
              "/user/signup",
              userPayload
            );
            if (res.status === 201) {
              toast.success(res.data.message || "Signup successful");
              resetForm();
            //   navigate("/login");
            }
          } catch (err) {
            const status = err.response?.status;
            const message =
              err.response?.data?.message || "Unexpected error occurred";

            if (status === 400) {
              toast.error("All fields are required.");
            } else if (status === 409) {
              toast.error("User already exists with this email.");
            } else if (status >= 500) {
              toast.error("Server error. Please try again later.");
            } else {
              toast.error(message);
            }
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, errors, touched, handleBlur }) => (
          <Form className="card dark-card" autoComplete="off">
            <div className="grid-2">
              <div>
                <Field
                  name="name"
                  type="text"
                  placeholder="Name"
                  onFocus={() => setFocusedField("name")}
                  onBlur={(e) => { setFocusedField(null); handleBlur(e); }}
                />
                {touched.name && errors.name && focusedField !== "name" && (
                  <p className="error">{errors.name}</p>
                )}
              </div>
              <div>
                
                <Field
                  name="email"
                  type="email"
                  placeholder="Email"
                  onKeyDown={blockSpace}
                  onFocus={() => setFocusedField("email")}
                  onBlur={(e) => { setFocusedField(null); handleBlur(e); }}
                />
                {touched.email && errors.email && focusedField !== "email" && (
                  <p className="error">{errors.email}</p>
                )}
              </div>
            </div>

            <div className="grid-2">
              <div>
                <Field
                  name="dob"
                  type="date"
                  placeholder="Date of Birth"
                  onFocus={() => setFocusedField("dob")}
                  onBlur={(e) => { setFocusedField(null); handleBlur(e); }}
                />
                {touched.dob && errors.dob && focusedField !== "dob" && (
                  <p className="error">{errors.dob}</p>
                )}
              </div>
            </div>

            <div className="grid-2">
              <div>
                <Field
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  onKeyDown={blockSpace}
                  onFocus={() => setFocusedField("password")}
                  onBlur={(e) => { setFocusedField(null); handleBlur(e); }}
                />
                {touched.password && errors.password && focusedField !== "password" && (
                  <p className="error">{errors.password}</p>
                )}
              </div>
              <div>
                <Field
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Confirm Password"
                  onKeyDown={blockSpace}
                  onFocus={() => setFocusedField("confirmPassword")}
                  onBlur={(e) => { setFocusedField(null); handleBlur(e); }}
                />
                {touched.confirmPassword && errors.confirmPassword && focusedField !== "confirmPassword" && (
                  <p className="error">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            <div className="form-checkbox-row" style={{ marginBottom: "10px" }}>
              <label>
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                />{" "}
                Show Password
              </label>
            </div>

            <button type="submit" disabled={isSubmitting} onClick={() => navigate('/login')}>
              {isSubmitting ? "Signing up..." : "Signup"}
              
            </button>
            <p className="center" style={{ color: '#d1d5db' }}>
              Already have an account? <Link to="/login" className="link">Log In</Link>
              {/* <Link to="/login" className="link">
                Sign In
              </Link> */}
            </p>
          </Form>
        )}
      </Formik>
    </div>
  );
}

export default Signup;
