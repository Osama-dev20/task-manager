const Input = ({ label, value, type = "text", placeholder, onChange, required = false, rightElement }) => {
return (
    <div className="input-group">
      <label className="field">
        {label}

        <div className="field-box">
          <input
            type={type}
            value={value}
            placeholder={placeholder}
            onChange={onChange}
            required={required}
          />

          {rightElement}
        </div>
      </label>
    </div>
  );
};

export default Input;