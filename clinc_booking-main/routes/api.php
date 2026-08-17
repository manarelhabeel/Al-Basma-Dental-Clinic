<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\ContactController;


Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');


Route::post('/register',[AuthController::class,'register']);
Route::post('/login',[AuthController::class,'login']);

Route::middleware('auth:sanctum')->group(function(){

    Route::post('/logout',[AuthController::class,'logout']);

    Route::get('/doctors',[AppointmentController::class,'doctors']);
    Route::get('/patients',[UserController::class,'patients'])->middleware('role:admin');

    Route::get('/appointments',[AppointmentController::class,'index']);
    Route::post('/appointments',[AppointmentController::class,'store'])->middleware('role:patient');
    Route::put('/appointments/{id}/status',[AppointmentController::class,'updateStatus']);
    Route::delete('/appointments/{id}',[AppointmentController::class,'destroy']);
});
// Contact
Route::post('/contact', [ContactController::class, 'store']);
Route::middleware('auth:sanctum')->get('/contacts', [ContactController::class, 'index']);

