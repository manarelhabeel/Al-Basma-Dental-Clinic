<?php
namespace App\Http\Controllers;

use App\Models\User;

class UserController extends Controller
{
    public function patients(){
        return User::where('role','patient')->get();
    }

    public function doctors(){
        return User::where('role','doctor')->get();
    }
}
