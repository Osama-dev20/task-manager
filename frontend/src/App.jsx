import { BrowserRouter as Router , Routes , Route } from "react-router-dom"

//Auth
import Login from "./pages/Auth/Login";
import SignUp from "./pages/Auth/SignUp";

// Admin
import Dashboard from "./pages/Admin/Dashboard";
import CreateTask from "./pages/Admin/CreateTask";
import ManageUsers from "./pages/Admin/ManageUsers";
import ManageTasks from "./pages/Admin/ManageTasks";
import PrivteRoute from "./routes/PrivateRoute"

// User
import UserDashboard from "./pages/User/UserDashboard";
import MyTasks from "./pages/User/MyTasks"
import ViewTaskDetails from "./pages/User/ViewTaskDetails"


const App = () => {
  return (
    <div>
       <Router>
        <Routes>
           <Route path="/login"  element={<Login/>} />
           <Route path="/signUp" element={<SignUp/>} />

           {/* Admin Routes */}
          <Route element={<PrivteRoute  allowedRoles={["admin"]} />}> 
            <Route path="./pages/Admin/Dashboard.jsx" element={<Dashboard />} />
            <Route path="./pages/Admin/ManageTasks.jsx" element={<ManageTasks />} />
            <Route path="./pages/Admin/CreateTask.jsx" element={<CreateTask />} />
            <Route path="./pages/Admin/ManageUsers.jsx" element={<ManageUsers />} />
          </Route>

           {/* Useds Routes */}
          <Route element={<PrivteRoute  allowedRoles={["user"]} />}> 
            <Route path="./pages/User/UserDashboard.jsx" element={<UserDashboard />} />
            <Route path="./pages/User/MyTasks.jsx" element={<MyTasks />} />
            <Route path="./pages/User/ViewTaskDetails.jsx" element={<ViewTaskDetails/>}/>
          </Route> 

        </Routes>
       </Router>
    </div>
  )
}

export default App
