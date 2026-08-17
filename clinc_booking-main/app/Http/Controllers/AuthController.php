<?php
namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function register(Request $request){
        $request->validate([
            'name'=>'required|string',
            'phone'=>'required|unique:users,phone',
            'password'=>'required|min:6'
        ]);

        $user = User::create([
            'name'=>$request->name,
            'phone'=>$request->phone,
            'email'=>$request->email,
            'password'=>bcrypt($request->password),
            'role'=>'patient'
        ]);

        $token = $user->createToken('api')->plainTextToken;
        return response()->json(['user'=>$user,'token'=>$token],201);
    }

    public function login(Request $request){
        $request->validate([
            'phone'=>'required',
            'password'=>'required'
        ]);

        $user = User::where('phone',$request->phone)->first();

        if(!$user || !Hash::check($request->password,$user->password)){
            return response()->json(['message'=>"Invalid Credentials"],422);
        }

        $user->tokens()->delete();
        $token = $user->createToken('api')->plainTextToken;

        return response()->json(['user'=>$user,'token'=>$token]);
    }

    public function logout(Request $request){
        $request->user()->tokens()->delete();
        return response()->json(['message'=>'Logged out']);
    }
}
